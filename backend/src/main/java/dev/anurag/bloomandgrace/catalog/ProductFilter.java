package dev.anurag.bloomandgrace.catalog;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Predicate;

/** What a shopper has narrowed the catalog to. The offline copy in the front end mirrors these rules. */
record ProductFilter(String search, String category, String colour, Long minPrice, Long maxPrice, boolean inStock) {

    private static final char ESCAPE = '\\';

    Specification<Product> toSpecification() {
        return (product, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(product.get("active")));
            if (hasText(search)) {
                String pattern = "%" + escape(search.strip().toLowerCase(Locale.ROOT)) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(product.get("name")), pattern, ESCAPE),
                        cb.like(cb.lower(product.get("summary")), pattern, ESCAPE),
                        cb.like(cb.lower(product.get("description")), pattern, ESCAPE),
                        cb.like(cb.lower(product.get("category").get("name")), pattern, ESCAPE),
                        cb.like(product.get("colour"), pattern, ESCAPE)));
            }
            if (hasText(category)) {
                predicates.add(cb.equal(product.get("category").get("slug"), category));
            }
            if (hasText(colour)) {
                predicates.add(cb.equal(product.get("colour"), colour));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(product.get("pricePaise"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(product.get("pricePaise"), maxPrice));
            }
            if (inStock) {
                predicates.add(cb.greaterThan(product.get("stock"), 0));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String escape(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
