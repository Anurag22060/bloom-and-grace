package dev.anurag.bloomandgrace.order;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** A copy of what was bought, so later catalog changes do not rewrite past orders. */
@Embeddable
class OrderItem {

    @Column(name = "product_id")
    /* Null for a custom bouquet, whose slug is its code. */
    private Long productId;

    private String slug;
    private String name;

    @Column(name = "image_path")
    private String imagePath;

    @Column(name = "unit_price_paise")
    private long unitPricePaise;

    private int quantity;

    protected OrderItem() {
    }

    OrderItem(Long productId, String slug, String name, String imagePath, long unitPricePaise, int quantity) {
        this.productId = productId;
        this.slug = slug;
        this.name = name;
        this.imagePath = imagePath;
        this.unitPricePaise = unitPricePaise;
        this.quantity = quantity;
    }

    Long productId() {
        return productId;
    }

    String slug() {
        return slug;
    }

    String name() {
        return name;
    }

    String imagePath() {
        return imagePath;
    }

    long unitPricePaise() {
        return unitPricePaise;
    }

    int quantity() {
        return quantity;
    }
}
