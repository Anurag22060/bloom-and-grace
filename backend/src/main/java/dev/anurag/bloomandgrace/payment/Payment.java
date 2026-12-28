package dev.anurag.bloomandgrace.payment;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "payments")
class Payment {

    enum Outcome {
        SUCCESS, FAILURE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id")
    private long orderId;

    private String reference;

    @Enumerated(EnumType.STRING)
    private Outcome outcome;

    @Column(name = "amount_paise")
    private long amountPaise;

    @Column(name = "created_at")
    private Instant createdAt;

    protected Payment() {
    }

    Payment(long orderId, String reference, Outcome outcome, long amountPaise, Instant createdAt) {
        this.orderId = orderId;
        this.reference = reference;
        this.outcome = outcome;
        this.amountPaise = amountPaise;
        this.createdAt = createdAt;
    }
}
