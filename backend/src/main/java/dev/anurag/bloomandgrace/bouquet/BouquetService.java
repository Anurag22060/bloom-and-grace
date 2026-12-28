package dev.anurag.bloomandgrace.bouquet;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.catalog.ProductView;

@Service
public class BouquetService {

    private static final Map<String, String> PLURALS = Map.of("lily", "lilies");

    private final StemRepository stems;
    private final WrappingRepository wrappings;

    BouquetService(StemRepository stems, WrappingRepository wrappings) {
        this.stems = stems;
        this.wrappings = wrappings;
    }

    public static boolean isBouquet(String slug) {
        return slug.startsWith(BouquetCode.PREFIX);
    }

    /** Prices a bouquet from today's stem prices. Empty when the code names nothing we sell. */
    public Optional<Priced> describe(String code) {
        return BouquetCode.parse(code).flatMap(this::price);
    }

    Optional<Priced> price(BouquetCode bouquet) {
        Map<String, StemOption> options = stems.findAllByOrderById().stream()
                .collect(Collectors.toMap(StemOption::key, Function.identity()));
        Wrapping wrapping = wrappings.findAllByOrderById().stream()
                .filter(w -> w.code.equals(bouquet.wrapping()))
                .findFirst()
                .orElse(null);
        if (wrapping == null || !bouquet.stems().stream().allMatch(s -> options.containsKey(s.key()))) {
            return Optional.empty();
        }

        long total = wrapping.pricePaise;
        int available = Integer.MAX_VALUE;
        StringBuilder contents = new StringBuilder();
        for (BouquetCode.Stem stem : bouquet.stems()) {
            StemOption option = options.get(stem.key());
            total += option.pricePaise * stem.count();
            available = Math.min(available, option.stock / stem.count());
            String name = option.name.toLowerCase(Locale.ROOT);
            if (stem.count() > 1) {
                name = name.substring(0, name.length() - stem.kind().length())
                        + PLURALS.getOrDefault(stem.kind(), stem.kind() + "s");
            }
            contents.append(stem.count()).append(' ').append(name).append(", ");
        }
        contents.append(wrapping.name.toLowerCase(Locale.ROOT));

        String description = contents.toString();
        return Optional.of(new Priced(available, new ProductView(bouquet.format(),
                "Bouquet of " + bouquet.stemCount() + " stems", description, description, "bouquet-studio",
                "Bouquet Studio", bouquet.stems().get(0).colour(), total, available > 0, false, null, null)));
    }

    /** Stems needed for one bouquet, keyed and sorted as they must be reserved. */
    public SortedMap<String, Integer> stemsIn(String code) {
        SortedMap<String, Integer> needed = new TreeMap<>();
        BouquetCode.parse(code).orElseThrow().stems().forEach(stem -> needed.put(stem.key(), stem.count()));
        return needed;
    }

    /** Takes the stems if enough are left. */
    @Transactional(propagation = Propagation.MANDATORY)
    public boolean reserve(String stemKey, int quantity) {
        String[] parts = stemKey.split("-");
        return stems.takeStock(parts[0], parts[1], quantity) == 1;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void release(String stemKey, int quantity) {
        String[] parts = stemKey.split("-");
        stems.returnStock(parts[0], parts[1], quantity);
    }

    /** The bouquet as a cart or order line, with how many of it the stems allow. */
    public record Priced(int available, ProductView product) {
    }
}
