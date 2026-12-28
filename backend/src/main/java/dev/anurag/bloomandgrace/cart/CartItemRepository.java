package dev.anurag.bloomandgrace.cart;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

interface CartItemRepository extends JpaRepository<CartItem, Long> {

    List<CartItem> findByUserIdOrderById(long userId);

    Optional<CartItem> findByUserIdAndProductId(long userId, long productId);

    Optional<CartItem> findByUserIdAndBouquetCode(long userId, String bouquetCode);

    long countByUserId(long userId);
}
