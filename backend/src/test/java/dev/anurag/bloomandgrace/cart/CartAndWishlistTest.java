package dev.anurag.bloomandgrace.cart;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "app.rate-limit.register-per-ip=1000")
class CartAndWishlistTest {

    @Autowired
    MockMvc mvc;

    @Test
    void guestsGetPricesFromTheServerOnly() throws Exception {
        mvc.perform(json(post("/api/v1/cart/quote"), """
                {"items":[{"slug":"ivory-roses","quantity":2,"pricePaise":1},{"slug":"gone","quantity":1}]}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lines.length()").value(1))
                .andExpect(jsonPath("$.subtotalPaise").value(179800))
                .andExpect(jsonPath("$.itemCount").value(2));
    }

    @Test
    void cartAndWishlistNeedAnAccount() throws Exception {
        mvc.perform(get("/api/v1/cart")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/wishlist")).andExpect(status().isUnauthorized());
        mvc.perform(json(post("/api/v1/cart/merge"), "{\"items\":[]}")).andExpect(status().isUnauthorized());
    }

    @Test
    void settingAQuantityRespectsStockAndLimits() throws Exception {
        String me = newAccount();
        set(me, "ivory-roses", 3).andExpect(status().isOk()).andExpect(jsonPath("$.subtotalPaise").value(269700));
        set(me, "ivory-roses", 1).andExpect(jsonPath("$.itemCount").value(1));
        set(me, "ivory-roses", 11).andExpect(status().isBadRequest());
        set(me, "ivory-roses", 0).andExpect(status().isBadRequest());
        // Six in stock.
        set(me, "shell-pink-peonies", 7).andExpect(status().isConflict());
        set(me, "candy-stripe-tulips", 1).andExpect(status().isConflict());
        set(me, "no-such-flower", 1).andExpect(status().isNotFound());
        send(me, delete("/api/v1/cart/items/ivory-roses")).andExpect(jsonPath("$.lines.length()").value(0));
    }

    @Test
    void mergingKeepsTheLargerQuantityAndCanBeRepeated() throws Exception {
        String me = newAccount();
        set(me, "ivory-roses", 3);
        String guest = """
                {"items":[{"slug":"ivory-roses","quantity":1},{"slug":"velvet-red-roses","quantity":2},
                          {"slug":"gone","quantity":1}]}""";
        for (int attempt = 0; attempt < 2; attempt++) {
            send(me, json(post("/api/v1/cart/merge"), guest))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.lines.length()").value(2))
                    .andExpect(jsonPath("$.itemCount").value(5));
        }
    }

    @Test
    void eachPersonSeesOnlyTheirOwn() throws Exception {
        String first = newAccount();
        String second = newAccount();
        set(first, "ivory-roses", 2);
        send(first, put("/api/v1/wishlist/ivory-roses")).andExpect(status().isNoContent());

        send(second, get("/api/v1/cart")).andExpect(jsonPath("$.lines.length()").value(0));
        send(second, get("/api/v1/wishlist")).andExpect(jsonPath("$.length()").value(0));
        send(second, delete("/api/v1/cart/items/ivory-roses")).andExpect(status().isOk());
        send(second, delete("/api/v1/wishlist/ivory-roses")).andExpect(status().isNoContent());

        send(first, get("/api/v1/cart")).andExpect(jsonPath("$.itemCount").value(2));
        send(first, get("/api/v1/wishlist")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void savingTwiceKeepsOneWishlistEntry() throws Exception {
        String me = newAccount();
        send(me, put("/api/v1/wishlist/ivory-roses")).andExpect(status().isNoContent());
        send(me, put("/api/v1/wishlist/ivory-roses")).andExpect(status().isNoContent());
        send(me, put("/api/v1/wishlist/velvet-red-roses"));
        send(me, get("/api/v1/wishlist"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].slug").value("velvet-red-roses"));
    }

    @Test
    void simultaneousRequestsForOneProductDoNotCollide() throws Exception {
        String me = newAccount();
        List<Callable<Integer>> requests = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            requests.add(() -> set(me, "ivory-roses", 2).andReturn().getResponse().getStatus());
            requests.add(() -> send(me, put("/api/v1/wishlist/ivory-roses")).andReturn().getResponse().getStatus());
        }
        try (var pool = Executors.newFixedThreadPool(6)) {
            for (var result : pool.invokeAll(requests)) {
                assertThat(result.get()).isIn(200, 204);
            }
        }
        send(me, get("/api/v1/cart")).andExpect(jsonPath("$.lines.length()").value(1));
        send(me, get("/api/v1/wishlist")).andExpect(jsonPath("$.length()").value(1));
    }

    private String newAccount() throws Exception {
        String body = mvc.perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Cart Person","email":"%s@example.test","password":"correct-horse-battery"}"""
                .formatted(UUID.randomUUID())))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private ResultActions set(String token, String slug, int quantity) throws Exception {
        return send(token, json(put("/api/v1/cart/items/" + slug), "{\"quantity\":" + quantity + "}"));
    }

    private ResultActions send(String token, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }
}
