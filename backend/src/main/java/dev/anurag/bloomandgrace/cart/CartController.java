package dev.anurag.bloomandgrace.cart;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The signed-in routes act only on the caller's own cart, taken from the token. */
@RestController
@RequestMapping("/api/v1/cart")
class CartController {

    private final CartService cart;

    CartController(CartService cart) {
        this.cart = cart;
    }

    @PostMapping("/quote")
    CartView quote(@Valid @RequestBody ItemsRequest body) {
        return cart.quote(body.items());
    }

    @GetMapping
    CartView view(@AuthenticationPrincipal Jwt jwt) {
        return cart.view(userId(jwt));
    }

    @PutMapping("/items/{slug}")
    CartView set(@AuthenticationPrincipal Jwt jwt, @PathVariable String slug,
            @Valid @RequestBody QuantityRequest body) {
        return cart.set(userId(jwt), slug, body.quantity());
    }

    @DeleteMapping("/items/{slug}")
    CartView remove(@AuthenticationPrincipal Jwt jwt, @PathVariable String slug) {
        return cart.remove(userId(jwt), slug);
    }

    @PostMapping("/merge")
    CartView merge(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ItemsRequest body) {
        return cart.merge(userId(jwt), body.items());
    }

    private static long userId(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    record QuantityRequest(@Min(1) @Max(CartView.MAX_QUANTITY) int quantity) {
    }

    record ItemRequest(@NotBlank @Size(max = 160) String slug, @Min(1) @Max(CartView.MAX_QUANTITY) int quantity) {
    }

    record ItemsRequest(@NotNull @Size(max = CartView.MAX_LINES) List<@NotNull @Valid ItemRequest> items) {
    }
}
