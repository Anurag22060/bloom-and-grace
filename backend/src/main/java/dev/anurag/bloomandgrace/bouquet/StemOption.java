package dev.anurag.bloomandgrace.bouquet;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "bouquet_stems")
class StemOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    String kind;
    String colour;
    String name;

    @Column(name = "price_paise")
    long pricePaise;

    /* Changed only by the update queries. */
    @Column(updatable = false)
    int stock;

    String key() {
        return kind + "-" + colour;
    }
}
