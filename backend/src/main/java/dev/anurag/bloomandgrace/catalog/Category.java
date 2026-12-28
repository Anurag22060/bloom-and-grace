package dev.anurag.bloomandgrace.catalog;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "categories")
class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String slug;
    private String name;
    private String description;
    private int position;

    protected Category() {
    }

    static Category create(String slug) {
        Category category = new Category();
        category.slug = slug;
        return category;
    }

    void edit(String name, String description, int position) {
        this.name = name;
        this.description = description;
        this.position = position;
    }

    int getPosition() {
        return position;
    }

    String getSlug() {
        return slug;
    }

    String getName() {
        return name;
    }

    String getDescription() {
        return description;
    }
}
