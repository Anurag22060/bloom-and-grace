package dev.anurag.bloomandgrace.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CatalogTest {

    @Autowired
    MockMvc mvc;

    @Test
    void browsingNeedsNoAccount() throws Exception {
        mvc.perform(get("/api/v1/categories")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(5));
        mvc.perform(get("/api/v1/products/ivory-roses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pricePaise").value(89900))
                .andExpect(jsonPath("$.photo").doesNotExist())
                .andExpect(jsonPath("$.stock").doesNotExist());
        // A borrowed photograph keeps its credit.
        mvc.perform(get("/api/v1/products/white-moth-orchid")).andExpect(jsonPath("$.photo.licence").exists());
        mvc.perform(get("/api/v1/products/no-such-flower")).andExpect(status().isNotFound());
    }

    @Test
    void pagesCoverTheCatalogWithoutOverlap() throws Exception {
        List<String> seen = new ArrayList<>();
        for (int page = 0; page < 4; page++) {
            seen.addAll(read("/api/v1/products?sort=price-asc&size=5&page=" + page, "$.items[*].slug"));
        }
        assertThat(seen).hasSize(18).doesNotHaveDuplicates();
    }

    @Test
    void sortsByPriceAndName() throws Exception {
        List<Integer> prices = read("/api/v1/products?sort=price-desc&size=48", "$.items[*].pricePaise");
        assertThat(prices).isSortedAccordingTo((a, b) -> b - a);
        List<String> names = read("/api/v1/products?sort=name&size=48", "$.items[*].name");
        assertThat(names).isSorted();
        List<Boolean> featured = read("/api/v1/products?size=48", "$.items[*].featured");
        assertThat(featured).isSortedAccordingTo((a, b) -> Boolean.compare(b, a));
    }

    @Test
    void filtersCombine() throws Exception {
        List<String> slugs = read("/api/v1/products?category=roses&colour=pink&maxPrice=90000", "$.items[*].slug");
        assertThat(slugs).containsExactly("coral-blush-roses");
        List<String> soldOut = read("/api/v1/products?q=striped", "$.items[*].slug");
        assertThat(soldOut).containsExactly("candy-stripe-tulips");
        mvc.perform(get("/api/v1/products?q=striped&inStock=true")).andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void searchTreatsWildcardsAsText() throws Exception {
        for (String term : new String[] { "%", "_", "\\" }) {
            mvc.perform(get("/api/v1/products").param("q", term))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalItems").value(0));
        }
    }

    @Test
    void rejectsBadParameters() throws Exception {
        for (String query : new String[] { "size=0", "size=500", "page=-1", "sort=stock", "maxPrice=abc" }) {
            mvc.perform(get("/api/v1/products?" + query)).andExpect(status().isBadRequest());
        }
    }

    private <T> List<T> read(String url, String path) throws Exception {
        String body = mvc.perform(get(url)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, path);
    }
}
