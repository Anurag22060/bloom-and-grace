package dev.anurag.bloomandgrace.cart;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import org.springframework.stereotype.Component;

import dev.anurag.bloomandgrace.bouquet.BouquetService;
import dev.anurag.bloomandgrace.catalog.CatalogLookup;
import dev.anurag.bloomandgrace.catalog.ProductView;

/** Everything that can sit in a cart: catalog products and custom bouquets. */
@Component
class CartCatalog {

    private final CatalogLookup products;
    private final BouquetService bouquets;

    CartCatalog(CatalogLookup products, BouquetService bouquets) {
        this.products = products;
        this.bouquets = bouquets;
    }

    Map<String, Sellable> bySlugs(Collection<String> slugs) {
        Map<String, Sellable> found = new LinkedHashMap<>();
        products.bySlugs(slugs.stream().filter(slug -> !BouquetService.isBouquet(slug)).toList())
                .forEach((slug, item) -> found.put(slug, Sellable.of(item)));
        slugs.stream().filter(BouquetService::isBouquet).forEach(code -> bouquets.describe(code)
                .ifPresent(priced -> found.put(code, Sellable.of(code, priced))));
        return found;
    }

    /** Saved lines that no longer name anything on sale are left out. */
    List<CartView.Line> lines(List<CartItem> saved) {
        Map<Long, CatalogLookup.Item> found = products.byIds(
                saved.stream().filter(item -> item.getProductId() != null).map(CartItem::getProductId).toList());
        return saved.stream().flatMap(item -> {
            Sellable sellable = item.getProductId() != null
                    ? found.containsKey(item.getProductId()) ? Sellable.of(found.get(item.getProductId())) : null
                    : bouquets.describe(item.getBouquetCode())
                            .map(priced -> Sellable.of(item.getBouquetCode(), priced))
                            .orElse(null);
            return sellable == null ? Stream.<CartView.Line>empty()
                    : Stream.of(CartView.Line.of(sellable, item.getQuantity()));
        }).toList();
    }

    /** Exactly one of productId and bouquetCode is set. */
    record Sellable(Long productId, String bouquetCode, int stock, ProductView product) {

        static Sellable of(CatalogLookup.Item item) {
            return new Sellable(item.id(), null, item.stock(), item.product());
        }

        static Sellable of(String code, BouquetService.Priced priced) {
            return new Sellable(null, code, priced.available(), priced.product());
        }
    }
}
