package dev.anurag.bloomandgrace.order;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

@Entity
@Table(name = "orders")
class CustomerOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    String number;

    @Column(name = "user_id")
    long userId;

    @Column(name = "idempotency_key")
    String idempotencyKey;

    @Column(name = "request_hash")
    String requestHash;

    @Enumerated(EnumType.STRING)
    OrderStatus status;

    @Column(name = "total_paise")
    long totalPaise;

    @Column(name = "recipient_name")
    String recipientName;

    String phone;

    @Column(name = "address_line1")
    String addressLine1;

    @Column(name = "address_line2")
    String addressLine2;

    String city;
    String state;
    String pincode;

    @Column(name = "gift_message")
    String giftMessage;

    @Column(name = "delivery_date")
    LocalDate deliveryDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "delivery_slot")
    DeliverySlot deliverySlot;

    @Column(name = "created_at")
    Instant createdAt;

    @Column(name = "expires_at")
    Instant expiresAt;

    @ElementCollection
    @CollectionTable(name = "order_items", joinColumns = @JoinColumn(name = "order_id"))
    @OrderBy("productId")
    List<OrderItem> items = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "order_events", joinColumns = @JoinColumn(name = "order_id"))
    @OrderBy("createdAt")
    List<OrderEvent> events = new ArrayList<>();
}
