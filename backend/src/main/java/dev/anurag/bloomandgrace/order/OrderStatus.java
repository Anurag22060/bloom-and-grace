package dev.anurag.bloomandgrace.order;

public enum OrderStatus {
    PENDING_PAYMENT, PLACED, PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, EXPIRED;

    boolean customerMayCancel() {
        return this == PENDING_PAYMENT || this == PLACED;
    }
}
