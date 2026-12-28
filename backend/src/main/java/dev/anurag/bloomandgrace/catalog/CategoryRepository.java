package dev.anurag.bloomandgrace.catalog;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findAllByOrderByPosition();

    Optional<Category> findBySlug(String slug);

    boolean existsBySlug(String slug);
}
