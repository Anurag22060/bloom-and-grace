package dev.anurag.bloomandgrace.wishlist;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.auth.AccountLock;
import dev.anurag.bloomandgrace.catalog.CatalogLookup;
import dev.anurag.bloomandgrace.catalog.ProductView;
import dev.anurag.bloomandgrace.common.ApiException;

@Service
class WishlistService {

    private final WishlistItemRepository items;
    private final CatalogLookup catalog;
    private final AccountLock accountLock;
    private final Clock clock;

    WishlistService(WishlistItemRepository items, CatalogLookup catalog, AccountLock accountLock, Clock clock) {
        this.items = items;
        this.catalog = catalog;
        this.accountLock = accountLock;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    List<ProductView> list(long userId) {
        List<Long> ids = items.findByUserIdOrderByIdDesc(userId).stream().map(WishlistItem::getProductId).toList();
        Map<Long, CatalogLookup.Item> found = catalog.byIds(ids);
        return ids.stream().map(found::get).filter(Objects::nonNull).map(CatalogLookup.Item::product).toList();
    }

    @Transactional
    void add(long userId, String slug) {
        accountLock.acquire(userId);
        long productId = productId(slug);
        if (items.findByUserIdAndProductId(userId, productId).isEmpty()) {
            items.save(new WishlistItem(userId, productId, clock.instant()));
        }
    }

    @Transactional
    void remove(long userId, String slug) {
        accountLock.acquire(userId);
        items.findByUserIdAndProductId(userId, productId(slug)).ifPresent(items::delete);
    }

    private long productId(String slug) {
        CatalogLookup.Item product = catalog.bySlugs(List.of(slug)).get(slug);
        if (product == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "We could not find that flower.");
        }
        return product.id();
    }
}
