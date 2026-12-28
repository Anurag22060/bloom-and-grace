package dev.anurag.bloomandgrace.order;

public enum DeliverySlot {
    MORNING("9 am to 12 noon"),
    AFTERNOON("12 noon to 4 pm"),
    EVENING("4 pm to 8 pm");

    private final String label;

    DeliverySlot(String label) {
        this.label = label;
    }

    String label() {
        return label;
    }
}
