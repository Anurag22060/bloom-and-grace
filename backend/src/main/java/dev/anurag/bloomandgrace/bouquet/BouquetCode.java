package dev.anurag.bloomandgrace.bouquet;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * A custom bouquet written as one short string, such as
 * {@code byo~kraft~rose-red-5~tulip-pink-3}. The same choices always give the same string, so
 * a cart can treat a bouquet like any other item. It holds no prices.
 */
record BouquetCode(String wrapping, List<Stem> stems) {

    static final String PREFIX = "byo~";
    static final int MIN_STEMS = 3;
    static final int MAX_STEMS = 24;
    static final int MAX_PER_STEM = 12;
    static final int MAX_KINDS = 6;

    private static final Pattern STEM = Pattern.compile("([a-z]{1,10})-([a-z]{1,10})-([1-9]\\d?)");
    private static final Pattern WRAPPING = Pattern.compile("[a-z]{1,10}");

    record Stem(String kind, String colour, int count) {

        Stem {
            kind = kind == null ? "" : kind;
            colour = colour == null ? "" : colour;
        }

        String key() {
            return kind + "-" + colour;
        }
    }

    /** Sorts the stems and checks the limits. */
    static Optional<BouquetCode> of(String wrapping, List<Stem> stems) {
        List<Stem> sorted = new ArrayList<>(stems);
        sorted.sort(Comparator.comparing(Stem::key));
        boolean distinct = sorted.stream().map(Stem::key).distinct().count() == sorted.size();
        int total = sorted.stream().mapToInt(Stem::count).sum();
        boolean named = sorted.stream().allMatch(s -> WRAPPING.matcher(s.kind()).matches() && WRAPPING.matcher(s.colour()).matches());
        if (!WRAPPING.matcher(wrapping).matches() || !named || !distinct || sorted.size() > MAX_KINDS || total < MIN_STEMS
                || total > MAX_STEMS || sorted.stream().anyMatch(s -> s.count() < 1 || s.count() > MAX_PER_STEM)) {
            return Optional.empty();
        }
        return Optional.of(new BouquetCode(wrapping, List.copyOf(sorted)));
    }

    /** Accepts only the canonical spelling, so one bouquet cannot appear twice under two codes. */
    static Optional<BouquetCode> parse(String code) {
        String[] parts = code.split("~", -1);
        if (!code.startsWith(PREFIX) || parts.length < 3 || parts.length > 2 + MAX_KINDS) {
            return Optional.empty();
        }
        List<Stem> stems = new ArrayList<>();
        for (int i = 2; i < parts.length; i++) {
            var match = STEM.matcher(parts[i]);
            if (!match.matches()) {
                return Optional.empty();
            }
            stems.add(new Stem(match.group(1), match.group(2), Integer.parseInt(match.group(3))));
        }
        return of(parts[1], stems).filter(bouquet -> bouquet.format().equals(code));
    }

    String format() {
        StringBuilder code = new StringBuilder(PREFIX).append(wrapping);
        stems.forEach(stem -> code.append('~').append(stem.key()).append('-').append(stem.count()));
        return code.toString();
    }

    int stemCount() {
        return stems.stream().mapToInt(Stem::count).sum();
    }
}
