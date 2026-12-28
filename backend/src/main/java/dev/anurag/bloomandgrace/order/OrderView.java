package dev.anurag.bloomandgrace.order;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record OrderView(String number, String status, Instant createdAt, Instant expiresAt, LocalDate deliveryDate,
        String deliverySlot, String recipientName, String phone, String addressLine1, String addressLine2,
        String city, String state, String pincode, String giftMessage, List<Item> items, long totalPaise,
        List<Event> history, boolean canCancel) {

    static OrderView of(CustomerOrder o) {
        return new OrderView(o.number, o.status.name(), o.createdAt,
                o.status == OrderStatus.PENDING_PAYMENT ? o.expiresAt : null, o.deliveryDate,
                o.deliverySlot.label(), o.recipientName, o.phone, o.addressLine1, o.addressLine2, o.city, o.state,
                o.pincode, o.giftMessage,
                o.items.stream()
                        .map(i -> new Item(i.slug(), i.name(), i.imagePath(), i.unitPricePaise(), i.quantity(),
                                i.unitPricePaise() * i.quantity()))
                        .toList(),
                o.totalPaise,
                o.events.stream().map(e -> new Event(e.status().name(), e.createdAt())).toList(),
                o.status.customerMayCancel());
    }

    public record Item(String slug, String name, String image, long unitPricePaise, int quantity,
            long lineTotalPaise) {
    }

    public record Event(String status, Instant at) {
    }
}
