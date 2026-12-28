package dev.anurag.bloomandgrace.bouquet;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.common.ApiException;

/** Stem prices and stock, for administrators only. */
@Service
@Transactional
public class StemAdmin {

    public static final int MAX_STOCK = 100_000;

    private final StemRepository stems;

    StemAdmin(StemRepository stems) {
        this.stems = stems;
    }

    @Transactional(readOnly = true)
    public List<AdminStem> list() {
        return stems.findAllByOrderById().stream().map(AdminStem::of).toList();
    }

    public AdminStem setPrice(String key, long pricePaise) {
        StemOption stem = find(key);
        stem.pricePaise = pricePaise;
        return AdminStem.of(stem);
    }

    public AdminStem adjustStock(String key, int change) {
        StemOption stem = find(key);
        if (stems.adjustStock(stem.kind, stem.colour, change, MAX_STOCK) == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Stock must stay between 0 and " + MAX_STOCK + ".");
        }
        return AdminStem.of(find(key));
    }

    private StemOption find(String key) {
        String[] parts = key.split("-", 2);
        return stems.findByKindAndColour(parts[0], parts.length > 1 ? parts[1] : "")
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "We could not find that stem."));
    }

    public record AdminStem(String key, String name, long pricePaise, int stock) {

        static AdminStem of(StemOption s) {
            return new AdminStem(s.key(), s.name, s.pricePaise, s.stock);
        }
    }
}
