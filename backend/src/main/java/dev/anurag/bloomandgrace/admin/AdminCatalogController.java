package dev.anurag.bloomandgrace.admin;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.bouquet.StemAdmin;
import dev.anurag.bloomandgrace.catalog.CatalogAdmin;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Every route under /api/v1/admin requires the ADMIN role. */
@RestController
@RequestMapping("/api/v1/admin")
class AdminCatalogController {

    private static final long MIN_PRICE = 100;
    private static final long MAX_PRICE = 100_000_00;

    private final CatalogAdmin catalog;
    private final StemAdmin stems;

    AdminCatalogController(CatalogAdmin catalog, StemAdmin stems) {
        this.catalog = catalog;
        this.stems = stems;
    }

    @GetMapping("/products")
    List<CatalogAdmin.AdminProduct> products() {
        return catalog.products();
    }

    @GetMapping("/products/{slug}")
    CatalogAdmin.AdminProduct product(@PathVariable String slug) {
        return catalog.product(slug);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    CatalogAdmin.AdminProduct create(@Valid @RequestBody NewProduct body) {
        return catalog.create(body.product().toChange(), body.stock());
    }

    /** Stock is not part of this: see the stock route. */
    @PutMapping("/products/{slug}")
    CatalogAdmin.AdminProduct update(@PathVariable String slug, @Valid @RequestBody ProductForm body) {
        return catalog.update(slug, body.toChange());
    }

    @DeleteMapping("/products/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void archive(@PathVariable String slug) {
        catalog.archive(slug);
    }

    @PostMapping("/products/{slug}/stock")
    CatalogAdmin.AdminProduct adjustStock(@PathVariable String slug, @Valid @RequestBody StockChange body) {
        return catalog.adjustStock(slug, body.change());
    }

    @GetMapping("/categories")
    List<CatalogAdmin.AdminCategory> categories() {
        return catalog.categories();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    CatalogAdmin.AdminCategory createCategory(@Valid @RequestBody CategoryForm body) {
        return catalog.createCategory(body.name(), body.description(), body.position());
    }

    @PutMapping("/categories/{slug}")
    CatalogAdmin.AdminCategory updateCategory(@PathVariable String slug, @Valid @RequestBody CategoryForm body) {
        return catalog.updateCategory(slug, body.name(), body.description(), body.position());
    }

    @DeleteMapping("/categories/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteCategory(@PathVariable String slug) {
        catalog.deleteCategory(slug);
    }

    @GetMapping("/stems")
    List<StemAdmin.AdminStem> stems() {
        return stems.list();
    }

    @PutMapping("/stems/{key}")
    StemAdmin.AdminStem setStemPrice(@PathVariable String key, @Valid @RequestBody PriceChange body) {
        return stems.setPrice(key, body.pricePaise());
    }

    @PostMapping("/stems/{key}/stock")
    StemAdmin.AdminStem adjustStemStock(@PathVariable String key, @Valid @RequestBody StockChange body) {
        return stems.adjustStock(key, body.change());
    }

    record ProductForm(
            @NotBlank(message = "Enter a name.") @Size(max = 120) String name,
            @NotBlank(message = "Choose a category.") String category,
            @NotBlank(message = "Enter a short summary.") @Size(max = 200) String summary,
            @NotBlank(message = "Enter a description.") @Size(max = 2000) String description,
            @NotNull(message = "Choose a colour.") @Pattern(regexp = "red|pink|white|yellow|orange|purple", message = "Choose a colour.") String colour,
            @Min(value = MIN_PRICE, message = "The price must be at least one rupee.") @Max(value = MAX_PRICE, message = "That price is too high.") long pricePaise,
            boolean featured,
            boolean active,
            @Size(max = 80) String photoFrom) {

        CatalogAdmin.ProductChange toChange() {
            return new CatalogAdmin.ProductChange(name, category, summary, description, colour, pricePaise,
                    featured, active, photoFrom);
        }
    }

    record NewProduct(@NotNull @Valid ProductForm product,
            @Min(value = 0, message = "Stock cannot be negative.") @Max(CatalogAdmin.MAX_STOCK) int stock) {
    }

    record CategoryForm(
            @NotBlank(message = "Enter a name.") @Size(max = 80) String name,
            @NotBlank(message = "Enter a description.") @Size(max = 300) String description,
            @Min(0) @Max(1000) int position) {
    }

    record StockChange(@Min(-CatalogAdmin.MAX_STOCK) @Max(CatalogAdmin.MAX_STOCK) int change) {
    }

    record PriceChange(@Min(MIN_PRICE) @Max(MAX_PRICE) long pricePaise) {
    }
}
