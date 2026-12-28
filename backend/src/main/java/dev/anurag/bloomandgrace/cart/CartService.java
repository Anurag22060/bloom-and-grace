package dev.anurag.bloomandgrace.cart;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.auth.AccountLock;
import dev.anurag.bloomandgrace.catalog.CatalogLookup;
import dev.anurag.bloomandgrace.common.ApiException;

@Service
class CartService {

    private final CartItemRepository items;
    private final CatalogLookup catalog;
    private final AccountLock accountLock;
    private final Clock clock;

    CartService(CartItemRepository items, CatalogLookup catalog, AccountLock accountLock, Clock clock) {
        this.items = items;
        this.catalog = catalog;
        this.accountLock = accountLock;
        this.clock = clock;
    }

    /** Prices a cart that lives in the browser, for someone who has not signed in. */
    CartView quote(List<CartController.ItemRequest> requested) {
        Map<String, Integer> wanted = combine(requested);
        Map<String, CatalogLookup.Item> found = catalog.bySlugs(wanted.keySet());
        return CartView.of(wanted.entrySet().stream()
                .filter(entry -> found.containsKey(entry.getKey()))
                .map(entry -> CartView.Line.of(found.get(entry.getKey()), entry.getValue()))
                .toList());
    }

    @Transactional(readOnly = true)
    CartView view(long userId) {
        List<CartItem> saved = items.findByUserIdOrderById(userId);
        Map<Long, CatalogLookup.Item> found = catalog.byIds(saved.stream().map(CartItem::getProductId).toList());
        return CartView.of(saved.stream()
                .map(item -> {
                    CatalogLookup.Item product = found.get(item.getProductId());
                    return product == null ? null : CartView.Line.of(product, item.getQuantity());
                })
                .filter(Objects::nonNull)
                .toList());
    }

    @Transactional
    CartView set(long userId, String slug, int quantity) {
        accountLock.acquire(userId);
        CatalogLookup.Item product = catalog.bySlugs(List.of(slug)).get(slug);
        if (product == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "We could not find that flower.");
        }
        int max = CartView.maxQuantity(product);
        if (max == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "That flower is out of stock.");
        }
        if (quantity > max) {
            throw new ApiException(HttpStatus.CONFLICT, "You can order up to " + max + " of these.");
        }
        items.findByUserIdAndProductId(userId, product.id()).ifPresentOrElse(
                item -> item.setQuantity(quantity),
                () -> {
                    if (items.countByUserId(userId) >= CartView.MAX_LINES) {
                        throw new ApiException(HttpStatus.CONFLICT, "Your cart is full.");
                    }
                    items.save(new CartItem(userId, product.id(), quantity, clock.instant()));
                });
        return view(userId);
    }

    @Transactional
    CartView remove(long userId, String slug) {
        accountLock.acquire(userId);
        CatalogLookup.Item product = catalog.bySlugs(List.of(slug)).get(slug);
        if (product != null) {
            items.findByUserIdAndProductId(userId, product.id()).ifPresent(items::delete);
        }
        return view(userId);
    }

    /**
     * Brings a guest cart into the account. The larger quantity wins rather than the sum, so
     * sending the same cart twice, after a lost response, changes nothing.
     */
    @Transactional
    CartView merge(long userId, List<CartController.ItemRequest> requested) {
        accountLock.acquire(userId);
        Map<String, Integer> wanted = combine(requested);
        Map<String, CatalogLookup.Item> found = catalog.bySlugs(wanted.keySet());
        long lines = items.countByUserId(userId);
        for (var entry : wanted.entrySet()) {
            CatalogLookup.Item product = found.get(entry.getKey());
            if (product == null) {
                continue;
            }
            var existing = items.findByUserIdAndProductId(userId, product.id());
            if (existing.isPresent()) {
                existing.get().setQuantity(Math.max(existing.get().getQuantity(), entry.getValue()));
            }
            else if (lines < CartView.MAX_LINES) {
                items.save(new CartItem(userId, product.id(), entry.getValue(), clock.instant()));
                lines++;
            }
        }
        return view(userId);
    }

    private static Map<String, Integer> combine(List<CartController.ItemRequest> requested) {
        Map<String, Integer> wanted = new LinkedHashMap<>();
        requested.forEach(item -> wanted.merge(item.slug(), item.quantity(), Math::max));
        return wanted;
    }
}
