package dev.anurag.bloomandgrace.order;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.common.ApiException;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1")
class OrderController {

    private final OrderService orders;
    private final OrderExpiry expiry;
    private final DeliveryCalendar calendar;

    OrderController(OrderService orders, OrderExpiry expiry, DeliveryCalendar calendar) {
        this.orders = orders;
        this.expiry = expiry;
        this.calendar = calendar;
    }

    @GetMapping("/delivery-options")
    DeliveryOptions deliveryOptions() {
        return new DeliveryOptions(calendar.openDates(),
                Arrays.stream(DeliverySlot.values()).map(slot -> new Slot(slot.name(), slot.label())).toList());
    }

    @PostMapping("/orders")
    ResponseEntity<OrderView> place(@AuthenticationPrincipal Jwt jwt,
            @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody PlaceOrderRequest body) {
        if (!key.matches("[A-Za-z0-9-]{8,64}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The Idempotency-Key header is not valid.");
        }
        expiry.sweep();
        OrderService.Placed placed = orders.place(userId(jwt), key, body);
        return ResponseEntity.status(placed.created() ? HttpStatus.CREATED : HttpStatus.OK).body(placed.order());
    }

    @GetMapping("/orders")
    List<OrderView> list(@AuthenticationPrincipal Jwt jwt) {
        expiry.sweep();
        return orders.list(userId(jwt));
    }

    @GetMapping("/orders/{number}")
    OrderView view(@AuthenticationPrincipal Jwt jwt, @PathVariable String number) {
        expiry.sweep();
        return orders.view(userId(jwt), number);
    }

    @PostMapping("/orders/{number}/cancel")
    OrderView cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable String number) {
        expiry.sweep();
        return orders.cancel(userId(jwt), number);
    }

    private static long userId(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    record DeliveryOptions(List<LocalDate> dates, List<Slot> slots) {
    }

    record Slot(String id, String label) {
    }
}
