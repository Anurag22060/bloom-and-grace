package dev.anurag.bloomandgrace.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

/** Custom bouquets from quote to cancelled order. Has its own database because it changes stock. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.rate-limit.register-per-ip=10000",
        "spring.datasource.url=jdbc:h2:mem:bouquets;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=15000" })
class BouquetOrderTest {

    private static final String CODE = "byo~kraft~rose-red-5~tulip-pink-3";
    private static final long PRICE = 5 * 8_000 + 3 * 9_000 + 5_000;

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void restock() {
        jdbc.update("update bouquet_stems set stock = 200");
    }

    @Test
    void theServerSetsThePrice() throws Exception {
        var quote = perform(json(post("/api/v1/bouquet/quote"), """
                {"wrapping":"kraft","pricePaise":1,"stems":[
                  {"kind":"tulip","colour":"pink","count":3},{"kind":"rose","colour":"red","count":5}]}"""));
        assertThat(quote.status()).isEqualTo(200);
        assertThat(quote.<String>read("$.code")).isEqualTo(CODE);
        assertThat(quote.<Integer>read("$.pricePaise")).isEqualTo((int) PRICE);
        assertThat(quote.<String>read("$.summary")).isEqualTo("5 red roses, 3 pink tulips, kraft paper");

        var cart = perform(json(post("/api/v1/cart/quote"), "{\"items\":[{\"slug\":\"" + CODE + "\",\"quantity\":2}]}"));
        assertThat(cart.<Integer>read("$.subtotalPaise")).isEqualTo((int) (2 * PRICE));
    }

    @Test
    void refusesWhatIsNotOnOffer() throws Exception {
        for (String body : new String[] {
                "{\"wrapping\":\"gold\",\"stems\":[{\"kind\":\"rose\",\"colour\":\"red\",\"count\":3}]}",
                "{\"wrapping\":\"kraft\",\"stems\":[{\"kind\":\"rose\",\"colour\":\"blue\",\"count\":3}]}",
                "{\"wrapping\":\"kraft\",\"stems\":[{\"count\":3}]}",
                "{\"wrapping\":\"kraft\",\"stems\":[{\"kind\":\"rose\",\"colour\":\"red\",\"count\":99}]}",
                "{\"wrapping\":\"kraft\",\"stems\":[null]}" }) {
            assertThat(perform(json(post("/api/v1/bouquet/quote"), body)).status()).as(body).isEqualTo(400);
        }
    }

    @Test
    void orderingTakesStemsAndCancellingReturnsThem() throws Exception {
        String me = newShopper();
        add(me, CODE, 2);
        add(me, "ivory-roses", 1);
        var order = place(me, 2 * PRICE + 89_900);

        assertThat(order.status()).isEqualTo(201);
        assertThat(order.<List<String>>read("$.items[*].name"))
                .contains("Bouquet of 8 stems: 5 red roses, 3 pink tulips, kraft paper");
        assertThat(stems("rose", "red")).isEqualTo(190);
        assertThat(stems("tulip", "pink")).isEqualTo(194);

        String number = order.read("$.number");
        assertThat(send(me, post("/api/v1/orders/" + number + "/cancel")).status()).isEqualTo(200);
        assertThat(stems("rose", "red")).isEqualTo(200);
        assertThat(stems("tulip", "pink")).isEqualTo(200);
    }

    @Test
    void simultaneousOrdersCannotOversellAStem() throws Exception {
        // Twelve red roses make two of these bouquets, whatever else is in them.
        jdbc.update("update bouquet_stems set stock = 12 where kind = 'rose' and colour = 'red'");
        List<String> shoppers = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            String shopper = newShopper();
            add(shopper, CODE, 1);
            shoppers.add(shopper);
        }
        List<Integer> statuses = new ArrayList<>();
        try (var pool = Executors.newFixedThreadPool(8)) {
            List<Future<Integer>> results = shoppers.stream()
                    .map(shopper -> pool.submit(() -> place(shopper, PRICE).status()))
                    .toList();
            for (var result : results) {
                statuses.add(result.get());
            }
        }

        assertThat(statuses).containsOnly(201, 409);
        assertThat(Collections.frequency(statuses, 201)).isEqualTo(2);
        assertThat(stems("rose", "red")).isEqualTo(2);
        assertThat(stems("tulip", "pink")).isEqualTo(194);
    }

    private int stems(String kind, String colour) {
        return jdbc.queryForObject("select stock from bouquet_stems where kind = ? and colour = ?", Integer.class,
                kind, colour);
    }

    private String newShopper() throws Exception {
        return perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Bouquet Person","email":"%s@example.test","password":"correct-horse-battery"}"""
                .formatted(UUID.randomUUID()))).read("$.accessToken");
    }

    private void add(String token, String slug, int quantity) throws Exception {
        assertThat(send(token, json(put("/api/v1/cart/items/" + slug), "{\"quantity\":" + quantity + "}")).status())
                .isEqualTo(200);
    }

    private Response place(String token, long expectedTotal) throws Exception {
        String date = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(1).toString();
        return send(token, json(post("/api/v1/orders").header("Idempotency-Key", UUID.randomUUID().toString()), """
                {"recipientName":"Sam","phone":"9876543210","addressLine1":"1 Garden Road","city":"Pune",
                 "state":"Maharashtra","pincode":"411001","deliveryDate":"%s","deliverySlot":"MORNING",
                 "expectedTotalPaise":%d}""".formatted(date, expectedTotal)));
    }

    private Response send(String token, MockHttpServletRequestBuilder request) throws Exception {
        return perform(request.header("Authorization", "Bearer " + token));
    }

    private Response perform(MockHttpServletRequestBuilder request) throws Exception {
        var response = mvc.perform(request).andReturn().getResponse();
        return new Response(response.getStatus(), response.getContentAsString());
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private record Response(int status, String body) {

        <T> T read(String path) {
            return JsonPath.read(body, path);
        }
    }
}
