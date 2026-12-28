package dev.anurag.bloomandgrace.common;

import java.text.Normalizer;
import java.util.Locale;

import org.springframework.http.HttpStatus;

public final class Slugs {

    private Slugs() {
    }

    /** A web address part made from a name: lower case letters, digits and hyphens. */
    public static String of(String name, int maxLength) {
        String slug = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (slug.length() > maxLength) {
            slug = slug.substring(0, maxLength).replaceAll("-$", "");
        }
        if (slug.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Use a name with some letters or numbers.");
        }
        return slug;
    }
}
