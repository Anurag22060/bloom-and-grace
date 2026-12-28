package dev.anurag.bloomandgrace.catalog;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.common.ApiException;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1")
class CatalogController {

    private final ProductRepository products;
    private final CategoryRepository categories;

    CatalogController(ProductRepository products, CategoryRepository categories) {
        this.products = products;
        this.categories = categories;
    }

    @GetMapping("/categories")
    List<CategoryView> categories() {
        return categories.findAllByOrderByPosition().stream()
                .map(c -> new CategoryView(c.getSlug(), c.getName(), c.getDescription()))
                .toList();
    }

    @GetMapping("/products")
    ProductPage products(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String colour,
            @RequestParam(required = false) @Min(0) Long minPrice,
            @RequestParam(required = false) @Min(0) Long maxPrice,
            @RequestParam(defaultValue = "false") boolean inStock,
            @RequestParam(defaultValue = "featured") String sort,
            @RequestParam(defaultValue = "0") @Min(0) @Max(1000) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(48) int size) {
        var filter = new ProductFilter(q, category, colour, minPrice, maxPrice, inStock);
        Page<Product> result = products.findAll(filter.toSpecification(), PageRequest.of(page, size, order(sort)));
        return new ProductPage(result.map(ProductView::of).getContent(), page, size, result.getTotalElements(),
                result.getTotalPages());
    }

    @GetMapping("/products/{slug}")
    ProductView product(@PathVariable String slug) {
        return products.findBySlugAndActiveTrue(slug)
                .map(ProductView::of)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "We could not find that flower."));
    }

    /** Ends every order with the slug, so pages never overlap and the offline copy can match it. */
    private static Sort order(String sort) {
        Sort primary = switch (sort) {
            case "featured" -> Sort.by(Sort.Order.desc("featured"));
            case "price-asc" -> Sort.by("pricePaise");
            case "price-desc" -> Sort.by(Sort.Order.desc("pricePaise"));
            case "name" -> Sort.by("name");
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown sort order.");
        };
        return primary.and(Sort.by("slug"));
    }

    record CategoryView(String slug, String name, String description) {
    }

    record ProductPage(List<ProductView> items, int page, int size, long totalItems, int totalPages) {
    }
}
