package dev.anurag.bloomandgrace.cart;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.auth.AccountLock;
import dev.anurag.bloomandgrace.common.ApiException;

@Service
class CartService {

    private final CartItemRepository items;
    private final CartCatalog catalog;
    private final AccountLock accountLock;
    private final Clock clock;

    CartService(CartItemRepository items, CartCatalog catalog, AccountLock accountLock, Clock clock) {
        this.items = items;
        this.catalog = catalog;
        this.accountLock = accountLock;
        this.clock = clock;
    }

    /** Prices a cart that lives in the browser, for someone who has not signed in. */
    CartView quote(List<CartController.ItemRequest> requested) {
        Map<String, Integer> wanted = combine(requested);
        Map<String, CartCatalog.Sellable> found = catalog.bySlugs(wanted.keySet());
        return CartView.of(wanted.entrySet().stream()
                .filter(entry -> found.containsKey(entry.getKey()))
                .map(entry -> CartView.Line.of(found.get(entry.getKey()), entry.getValue()))
                .toList());
    }

    @Transactional(readOnly = true)
    CartView view(long userId) {
        return CartView.of(catalog.lines(items.findByUserIdOrderById(userId)));
    }

    @Transactional
    CartView set(long userId, String slug, int quantity) {
        accountLock.acquire(userId);
        CartCatalog.Sellable product = catalog.bySlugs(List.of(slug)).get(slug);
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
        find(userId, product).ifPresentOrElse(
                item -> item.setQuantity(quantity),
                () -> {
                    if (items.countByUserId(userId) >= CartView.MAX_LINES) {
                        throw new ApiException(HttpStatus.CONFLICT, "Your cart is full.");
                    }
                    items.save(new CartItem(userId, product.productId(), product.bouquetCode(), quantity, clock.instant()));
                });
        return view(userId);
    }

    @Transactional
    CartView remove(long userId, String slug) {
        accountLock.acquire(userId);
        CartCatalog.Sellable product = catalog.bySlugs(List.of(slug)).get(slug);
        if (product != null) {
            find(userId, product).ifPresent(items::delete);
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
        Map<String, CartCatalog.Sellable> found = catalog.bySlugs(wanted.keySet());
        long lines = items.countByUserId(userId);
        for (var entry : wanted.entrySet()) {
            CartCatalog.Sellable product = found.get(entry.getKey());
            if (product == null) {
                continue;
            }
            var existing = find(userId, product);
            if (existing.isPresent()) {
                existing.get().setQuantity(Math.max(existing.get().getQuantity(), entry.getValue()));
            }
            else if (lines < CartView.MAX_LINES) {
                items.save(new CartItem(userId, product.productId(), product.bouquetCode(), entry.getValue(),
                        clock.instant()));
                lines++;
            }
        }
        return view(userId);
    }

    private Optional<CartItem> find(long userId, CartCatalog.Sellable sellable) {
        return sellable.productId() != null
                ? items.findByUserIdAndProductId(userId, sellable.productId())
                : items.findByUserIdAndBouquetCode(userId, sellable.bouquetCode());
    }

    private static Map<String, Integer> combine(List<CartController.ItemRequest> requested) {
        Map<String, Integer> wanted = new LinkedHashMap<>();
        requested.forEach(item -> wanted.merge(item.slug(), item.quantity(), Math::max));
        return wanted;
    }
}
