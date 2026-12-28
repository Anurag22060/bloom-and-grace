package dev.anurag.bloomandgrace.cart;

import java.util.List;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** What placing an order needs from the cart, inside the order's transaction. */
@Component
@Transactional(propagation = Propagation.MANDATORY)
public class CartCheckout {

    private final CartItemRepository items;

    CartCheckout(CartItemRepository items) {
        this.items = items;
    }

    public List<Line> lines(long userId) {
        return items.findByUserIdOrderById(userId).stream()
                .map(item -> new Line(item.getProductId(), item.getQuantity()))
                .toList();
    }

    public void clear(long userId) {
        items.deleteAll(items.findByUserIdOrderById(userId));
    }

    public record Line(long productId, int quantity) {
    }
}
