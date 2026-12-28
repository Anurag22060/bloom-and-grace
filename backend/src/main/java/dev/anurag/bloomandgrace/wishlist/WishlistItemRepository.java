package dev.anurag.bloomandgrace.wishlist;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

interface WishlistItemRepository extends JpaRepository<WishlistItem, Long> {

    /** Newest first. */
    List<WishlistItem> findByUserIdOrderByIdDesc(long userId);

    Optional<WishlistItem> findByUserIdAndProductId(long userId, long productId);
}
