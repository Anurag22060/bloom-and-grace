package dev.anurag.bloomandgrace.catalog;

import java.util.Collection;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

/** What other modules may ask the catalog. Products that are no longer sold are left out. */
@Service
public class CatalogLookup {

    private final ProductRepository products;

    CatalogLookup(ProductRepository products) {
        this.products = products;
    }

    public Map<String, Item> bySlugs(Collection<String> slugs) {
        return products.findBySlugInAndActiveTrue(slugs).stream()
                .map(CatalogLookup::item)
                .collect(Collectors.toMap(item -> item.product().slug(), Function.identity()));
    }

    public Map<Long, Item> byIds(Collection<Long> ids) {
        return products.findByIdInAndActiveTrue(ids).stream()
                .map(CatalogLookup::item)
                .collect(Collectors.toMap(Item::id, Function.identity()));
    }

    private static Item item(Product product) {
        return new Item(product.getId(), product.getStock(), ProductView.of(product));
    }

    public record Item(long id, int stock, ProductView product) {
    }
}
