package dev.anurag.bloomandgrace.order;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

@Embeddable
class OrderEvent {

    @Enumerated(EnumType.STRING)
    private OrderStatus status;

    @Column(name = "created_at")
    private Instant createdAt;

    protected OrderEvent() {
    }

    OrderEvent(OrderStatus status, Instant createdAt) {
        this.status = status;
        this.createdAt = createdAt;
    }

    OrderStatus status() {
        return status;
    }

    Instant createdAt() {
        return createdAt;
    }
}
