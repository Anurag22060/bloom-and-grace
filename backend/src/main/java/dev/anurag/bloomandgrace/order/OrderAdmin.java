package dev.anurag.bloomandgrace.order;

import java.time.Clock;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.common.ApiException;

/** Order handling, for administrators only. */
@Service
public class OrderAdmin {

    private static final int PAGE_SIZE = 20;

    /** Where an order may go next. Payment is the customer's step, so it is not listed. */
    private static final Map<OrderStatus, List<OrderStatus>> NEXT = Map.of(
            OrderStatus.PENDING_PAYMENT, List.of(OrderStatus.CANCELLED),
            OrderStatus.PLACED, List.of(OrderStatus.PREPARING, OrderStatus.CANCELLED),
            OrderStatus.PREPARING, List.of(OrderStatus.OUT_FOR_DELIVERY, OrderStatus.CANCELLED),
            OrderStatus.OUT_FOR_DELIVERY, List.of(OrderStatus.DELIVERED));

    private final OrderRepository orders;
    private final OrderService service;
    private final OrderExpiry expiry;
    private final Clock clock;

    OrderAdmin(OrderRepository orders, OrderService service, OrderExpiry expiry, Clock clock) {
        this.orders = orders;
        this.service = service;
        this.expiry = expiry;
        this.clock = clock;
    }

    /** Newest first. */
    @Transactional(readOnly = true)
    public OrderPage list(OrderStatus status, int page) {
        var request = PageRequest.of(page, PAGE_SIZE, Sort.by(Sort.Direction.DESC, "id"));
        Page<CustomerOrder> result = status == null ? orders.findAll(request) : orders.findByStatus(status, request);
        return new OrderPage(result.map(OrderView::of).getContent(), page, result.getTotalElements(),
                result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public AdminOrder view(String number) {
        return AdminOrder.of(find(number));
    }

    @Transactional
    public AdminOrder move(String number, OrderStatus to) {
        CustomerOrder order = find(number);
        if (!NEXT.getOrDefault(order.status, List.of()).contains(to)
                || orders.move(order.id, order.status, to) == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "This order cannot move to that status now.");
        }
        CustomerOrder moved = find(number);
        if (to == OrderStatus.CANCELLED) {
            service.returnStock(moved);
            moved = find(number);
        }
        moved.events.add(new OrderEvent(to, clock.instant()));
        return AdminOrder.of(moved);
    }

    /** Releases overdue orders first, so none is shown as waiting when its time has passed. */
    public void expireDue() {
        expiry.sweep();
    }

    private CustomerOrder find(String number) {
        return orders.findByNumber(number)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "We could not find that order."));
    }

    public record AdminOrder(OrderView order, List<OrderStatus> nextStatuses) {

        static AdminOrder of(CustomerOrder order) {
            return new AdminOrder(OrderView.of(order), NEXT.getOrDefault(order.status, List.of()));
        }
    }

    public record OrderPage(List<OrderView> items, int page, long totalItems, int totalPages) {
    }
}
