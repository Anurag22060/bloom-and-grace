package dev.anurag.bloomandgrace.catalog;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "products")
class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    private String slug;
    private String name;
    private String summary;
    private String description;
    private String colour;

    @Column(name = "price_paise")
    private long pricePaise;

    /* Saving a product must not undo stock taken by orders meanwhile. */
    @Column(updatable = false)
    private int stock;
    private boolean featured;
    private boolean active;

    @Column(name = "image_path")
    private String imagePath;

    @Column(name = "photo_author")
    private String photoAuthor;

    @Column(name = "photo_licence")
    private String photoLicence;

    @Column(name = "photo_licence_url")
    private String photoLicenceUrl;

    @Column(name = "photo_source_url")
    private String photoSourceUrl;

    @Column(name = "created_at")
    private Instant createdAt;

    protected Product() {
    }

    static Product create(String slug, int stock, Instant now) {
        Product product = new Product();
        product.slug = slug;
        product.stock = stock;
        product.createdAt = now;
        return product;
    }

    /** Everything an administrator may change. */
    void edit(Category category, String name, String summary, String description, String colour, long pricePaise,
            boolean featured, boolean active) {
        this.category = category;
        this.name = name;
        this.summary = summary;
        this.description = description;
        this.colour = colour;
        this.pricePaise = pricePaise;
        this.featured = featured;
        this.active = active;
    }

    /** Takes over another product's photograph together with its credit. */
    void usePhotoOf(Product other) {
        this.imagePath = other.imagePath;
        this.photoAuthor = other.photoAuthor;
        this.photoLicence = other.photoLicence;
        this.photoLicenceUrl = other.photoLicenceUrl;
        this.photoSourceUrl = other.photoSourceUrl;
    }

    boolean isActive() {
        return active;
    }

    Long getId() {
        return id;
    }

    Category getCategory() {
        return category;
    }

    String getSlug() {
        return slug;
    }

    String getName() {
        return name;
    }

    String getSummary() {
        return summary;
    }

    String getDescription() {
        return description;
    }

    String getColour() {
        return colour;
    }

    long getPricePaise() {
        return pricePaise;
    }

    int getStock() {
        return stock;
    }

    boolean isFeatured() {
        return featured;
    }

    String getImagePath() {
        return imagePath;
    }

    String getPhotoAuthor() {
        return photoAuthor;
    }

    String getPhotoLicence() {
        return photoLicence;
    }

    String getPhotoLicenceUrl() {
        return photoLicenceUrl;
    }

    String getPhotoSourceUrl() {
        return photoSourceUrl;
    }
}
