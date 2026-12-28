package dev.anurag.bloomandgrace.order;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.SortedMap;
import java.util.TreeMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.auth.AccountLock;
import dev.anurag.bloomandgrace.bouquet.BouquetService;
import dev.anurag.bloomandgrace.cart.CartCheckout;
import dev.anurag.bloomandgrace.catalog.CatalogLookup;
import dev.anurag.bloomandgrace.catalog.StockService;
import dev.anurag.bloomandgrace.common.ApiException;

@Service
public class OrderService {

    static final Duration PAYMENT_WINDOW = Duration.ofMinutes(30);
    /** Stops one account from holding the whole stock in unpaid orders. */
    static final int MAX_UNPAID_ORDERS = 3;

    private static final String NUMBER_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    private final OrderRepository orders;
    private final CartCheckout cart;
    private final CatalogLookup catalog;
    private final StockService stock;
    private final AccountLock accountLock;
    private final BouquetService bouquets;
    private final DeliveryCalendar calendar;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    OrderService(OrderRepository orders, CartCheckout cart, CatalogLookup catalog, StockService stock,
            AccountLock accountLock, DeliveryCalendar calendar, Clock clock, BouquetService bouquets) {
        this.orders = orders;
        this.cart = cart;
        this.catalog = catalog;
        this.stock = stock;
        this.accountLock = accountLock;
        this.bouquets = bouquets;
        this.calendar = calendar;
        this.clock = clock;
    }

    /**
     * Turns the cart into an order in one transaction: either all the stock is taken and the
     * cart emptied, or nothing changes.
     */
    @Transactional
    Placed place(long userId, String idempotencyKey, PlaceOrderRequest request) {
        // One order at a time per account, so a repeated request sees the first one's result.
        accountLock.acquire(userId);
        String hash = hash(request.toString());
        var earlier = orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (earlier.isPresent()) {
            if (!earlier.get().requestHash.equals(hash)) {
                throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT,
                        "That order key was already used for a different order.");
            }
            return new Placed(OrderView.of(earlier.get()), false);
        }
        if (!calendar.openDates().contains(request.deliveryDate())) {
            throw new ApiException(HttpStatus.CONFLICT, "That delivery date is no longer available.");
        }
        if (orders.countByUserIdAndStatus(userId, OrderStatus.PENDING_PAYMENT) >= MAX_UNPAID_ORDERS) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "You have unpaid orders. Pay or cancel one before placing another.");
        }

        List<CartCheckout.Line> cartLines = cart.lines(userId);
        // Products first, in id order, then bouquet stems in name order. Every order locks
        // rows in this same sequence, so two can never wait on each other.
        Set<Long> onSale = stock.onSale(
                cartLines.stream().map(CartCheckout.Line::productId).filter(Objects::nonNull).toList());
        List<CartCheckout.Line> lines = cartLines.stream()
                .filter(line -> line.productId() != null && onSale.contains(line.productId()))
                .sorted(Comparator.comparingLong(CartCheckout.Line::productId))
                .toList();
        List<CartCheckout.Line> custom = cartLines.stream().filter(line -> line.bouquetCode() != null).toList();
        if (lines.isEmpty() && custom.isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "Your cart is empty.");
        }
        for (CartCheckout.Line line : lines) {
            if (!stock.reserve(line.productId(), line.quantity())) {
                var product = catalog.byIds(List.of(line.productId())).get(line.productId());
                throw soldOut(product == null ? "One of the flowers" : product.product().name());
            }
        }
        SortedMap<String, Integer> stems = new TreeMap<>();
        custom.forEach(line -> addStems(stems, line.bouquetCode(), line.quantity()));
        stems.forEach((stem, quantity) -> {
            if (!bouquets.reserve(stem, quantity)) {
                throw soldOut("A flower in your bouquet");
            }
        });

        Map<Long, CatalogLookup.Item> products = catalog.byIds(lines.stream().map(CartCheckout.Line::productId).toList());
        CustomerOrder order = new CustomerOrder();
        for (CartCheckout.Line line : lines) {
            var product = products.get(line.productId()).product();
            order.items.add(new OrderItem(line.productId(), product.slug(), product.name(), product.image(),
                    product.pricePaise(), line.quantity()));
            order.totalPaise += product.pricePaise() * line.quantity();
        }
        for (CartCheckout.Line line : custom) {
            var bouquet = bouquets.describe(line.bouquetCode()).orElseThrow().product();
            order.items.add(new OrderItem(null, bouquet.slug(), bouquet.name() + ": " + bouquet.summary(), null,
                    bouquet.pricePaise(), line.quantity()));
            order.totalPaise += bouquet.pricePaise() * line.quantity();
        }
        if (order.totalPaise != request.expectedTotalPaise()) {
            throw new ApiException(HttpStatus.CONFLICT, "Prices have changed. Please check your cart.");
        }

        Instant now = clock.instant();
        order.number = newNumber();
        order.userId = userId;
        order.idempotencyKey = idempotencyKey;
        order.requestHash = hash;
        order.status = OrderStatus.PENDING_PAYMENT;
        order.recipientName = request.recipientName().strip();
        order.phone = request.phone();
        order.addressLine1 = request.addressLine1().strip();
        order.addressLine2 = blankToNull(request.addressLine2());
        order.city = request.city().strip();
        order.state = request.state().strip();
        order.pincode = request.pincode();
        order.giftMessage = blankToNull(request.giftMessage());
        order.deliveryDate = request.deliveryDate();
        order.deliverySlot = request.deliverySlot();
        order.createdAt = now;
        order.expiresAt = now.plus(PAYMENT_WINDOW);
        order.events.add(new OrderEvent(OrderStatus.PENDING_PAYMENT, now));
        orders.save(order);
        cart.clear(userId);
        return new Placed(OrderView.of(order), true);
    }

    @Transactional(readOnly = true)
    List<OrderView> list(long userId) {
        return orders.findTop50ByUserIdOrderByIdDesc(userId).stream().map(OrderView::of).toList();
    }

    @Transactional(readOnly = true)
    public OrderView view(long userId, String number) {
        return OrderView.of(find(userId, number));
    }

    @Transactional(readOnly = true)
    public long id(long userId, String number) {
        return find(userId, number).id;
    }

    /** Safe to repeat: paying a paid order changes nothing. */
    @Transactional
    public OrderView markPaid(long userId, String number) {
        CustomerOrder order = find(userId, number);
        if (order.status == OrderStatus.PENDING_PAYMENT && orders.markPaid(order.id, clock.instant()) == 1) {
            return record(userId, number, OrderStatus.PLACED);
        }
        CustomerOrder current = find(userId, number);
        if (current.status != OrderStatus.PLACED) {
            throw new ApiException(HttpStatus.CONFLICT, "This order can no longer be paid for.");
        }
        return OrderView.of(current);
    }

    @Transactional
    OrderView cancel(long userId, String number) {
        CustomerOrder order = find(userId, number);
        if (order.status == OrderStatus.CANCELLED) {
            return OrderView.of(order);
        }
        if (!order.status.customerMayCancel() || orders.move(order.id, order.status, OrderStatus.CANCELLED) == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "This order can no longer be cancelled.");
        }
        CustomerOrder cancelled = find(userId, number);
        returnStock(cancelled);
        return record(userId, number, OrderStatus.CANCELLED);
    }

    @Transactional
    void expire(long orderId) {
        if (orders.move(orderId, OrderStatus.PENDING_PAYMENT, OrderStatus.EXPIRED) == 1) {
            CustomerOrder order = orders.findById(orderId).orElseThrow();
            returnStock(order);
            order.events.add(new OrderEvent(OrderStatus.EXPIRED, clock.instant()));
        }
    }

    /** Returns stock in the same sequence in which it was taken. */
    private void returnStock(CustomerOrder order) {
        order.items.stream()
                .filter(item -> item.productId() != null)
                .sorted(Comparator.comparingLong(OrderItem::productId))
                .forEach(item -> stock.release(item.productId(), item.quantity()));
        SortedMap<String, Integer> stems = new TreeMap<>();
        order.items.stream()
                .filter(item -> item.productId() == null)
                .forEach(item -> addStems(stems, item.slug(), item.quantity()));
        stems.forEach(bouquets::release);
    }

    private void addStems(SortedMap<String, Integer> total, String code, int bouquetCount) {
        bouquets.stemsIn(code).forEach((stem, count) -> total.merge(stem, count * bouquetCount, Integer::sum));
    }

    private static ApiException soldOut(String name) {
        return new ApiException(HttpStatus.CONFLICT,
                name + " is no longer available in that quantity. Please check your cart.");
    }

    private OrderView record(long userId, String number, OrderStatus status) {
        CustomerOrder order = find(userId, number);
        order.events.add(new OrderEvent(status, clock.instant()));
        return OrderView.of(order);
    }

    /** Someone else's order looks exactly like one that does not exist. */
    private CustomerOrder find(long userId, String number) {
        return orders.findByNumberAndUserId(number, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "We could not find that order."));
    }

    private String newNumber() {
        StringBuilder number = new StringBuilder("BG-");
        for (int i = 0; i < 10; i++) {
            number.append(NUMBER_ALPHABET.charAt(random.nextInt(NUMBER_ALPHABET.length())));
        }
        return number.toString();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        }
        catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    record Placed(OrderView order, boolean created) {
    }
}
