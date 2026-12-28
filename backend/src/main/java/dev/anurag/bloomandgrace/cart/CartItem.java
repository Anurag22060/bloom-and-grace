package dev.anurag.bloomandgrace.cart;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "cart_items")
class CartItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private long userId;

    @Column(name = "product_id")
    private Long productId;

    @Column(name = "bouquet_code")
    private String bouquetCode;

    private int quantity;

    @Column(name = "created_at")
    private Instant createdAt;

    protected CartItem() {
    }

    CartItem(long userId, Long productId, String bouquetCode, int quantity, Instant createdAt) {
        this.userId = userId;
        this.productId = productId;
        this.bouquetCode = bouquetCode;
        this.quantity = quantity;
        this.createdAt = createdAt;
    }

    Long getProductId() {
        return productId;
    }

    String getBouquetCode() {
        return bouquetCode;
    }

    int getQuantity() {
        return quantity;
    }

    void setQuantity(int quantity) {
        this.quantity = quantity;
    }
}
