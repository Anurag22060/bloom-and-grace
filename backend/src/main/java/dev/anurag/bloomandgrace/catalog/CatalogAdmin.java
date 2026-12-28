package dev.anurag.bloomandgrace.catalog;

import java.time.Clock;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.common.ApiException;
import dev.anurag.bloomandgrace.common.Slugs;

/** Catalog changes, for administrators only. */
@Service
@Transactional
public class CatalogAdmin {

    public static final int MAX_STOCK = 100_000;

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final Clock clock;

    CatalogAdmin(ProductRepository products, CategoryRepository categories, Clock clock) {
        this.products = products;
        this.categories = categories;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<AdminProduct> products() {
        return products.findAllByOrderByNameAscIdAsc().stream().map(AdminProduct::of).toList();
    }

    @Transactional(readOnly = true)
    public AdminProduct product(String slug) {
        return AdminProduct.of(find(slug));
    }

    /** The address is fixed when the product is created, so links to it keep working. */
    public AdminProduct create(ProductChange change, int stock) {
        String slug = Slugs.of(change.name(), 80);
        if (products.existsBySlug(slug)) {
            throw new ApiException(HttpStatus.CONFLICT, "A product with that name already exists.");
        }
        Product product = Product.create(slug, stock, clock.instant());
        apply(product, change);
        try {
            return AdminProduct.of(products.saveAndFlush(product));
        }
        catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "A product with that name already exists.");
        }
    }

    public AdminProduct update(String slug, ProductChange change) {
        Product product = find(slug);
        apply(product, change);
        return AdminProduct.of(product);
    }

    /** Products are hidden, never deleted, because past orders refer to them. */
    public void archive(String slug) {
        Product p = find(slug);
        p.edit(p.getCategory(), p.getName(), p.getSummary(), p.getDescription(), p.getColour(), p.getPricePaise(),
                p.isFeatured(), false);
    }

    public AdminProduct adjustStock(String slug, int change) {
        find(slug);
        if (products.adjustStock(slug, change, MAX_STOCK) == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Stock must stay between 0 and " + MAX_STOCK + ".");
        }
        return AdminProduct.of(find(slug));
    }

    @Transactional(readOnly = true)
    public List<AdminCategory> categories() {
        return categories.findAllByOrderByPosition().stream().map(AdminCategory::of).toList();
    }

    public AdminCategory createCategory(String name, String description, int position) {
        String slug = Slugs.of(name, 60);
        if (categories.existsBySlug(slug)) {
            throw new ApiException(HttpStatus.CONFLICT, "A category with that name already exists.");
        }
        Category category = Category.create(slug);
        category.edit(name.strip(), description.strip(), position);
        return AdminCategory.of(categories.save(category));
    }

    public AdminCategory updateCategory(String slug, String name, String description, int position) {
        Category category = findCategory(slug);
        category.edit(name.strip(), description.strip(), position);
        return AdminCategory.of(category);
    }

    public void deleteCategory(String slug) {
        Category category = findCategory(slug);
        if (products.existsByCategory(category)) {
            throw new ApiException(HttpStatus.CONFLICT, "Move its products to another category first.");
        }
        categories.delete(category);
    }

    private void apply(Product product, ProductChange change) {
        product.edit(findCategory(change.category()), change.name().strip(), change.summary().strip(),
                change.description().strip(), change.colour(), change.pricePaise(), change.featured(),
                change.active());
        if (change.photoFrom() != null && !change.photoFrom().isBlank()) {
            product.usePhotoOf(find(change.photoFrom()));
        }
    }

    private Product find(String slug) {
        return products.findBySlug(slug)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "We could not find that product."));
    }

    private Category findCategory(String slug) {
        return categories.findBySlug(slug)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "We could not find that category."));
    }

    public record ProductChange(String name, String category, String summary, String description, String colour,
            long pricePaise, boolean featured, boolean active, String photoFrom) {
    }

    public record AdminProduct(String slug, String name, String category, String categoryName, String summary,
            String description, String colour, long pricePaise, int stock, boolean featured, boolean active,
            String image) {

        static AdminProduct of(Product p) {
            return new AdminProduct(p.getSlug(), p.getName(), p.getCategory().getSlug(), p.getCategory().getName(),
                    p.getSummary(), p.getDescription(), p.getColour(), p.getPricePaise(), p.getStock(),
                    p.isFeatured(), p.isActive(), p.getImagePath());
        }
    }

    public record AdminCategory(String slug, String name, String description, int position) {

        static AdminCategory of(Category c) {
            return new AdminCategory(c.getSlug(), c.getName(), c.getDescription(), c.getPosition());
        }
    }
}
