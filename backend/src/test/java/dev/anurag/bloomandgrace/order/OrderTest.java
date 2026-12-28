package dev.anurag.bloomandgrace.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;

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

/** Has its own database, because ordering changes the stock that other tests rely on. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.rate-limit.register-per-ip=10000",
        "spring.datasource.url=jdbc:h2:mem:orders;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=15000" })
class OrderTest {

    private static final String IVORY = "ivory-roses";
    private static final String PEONIES = "shell-pink-peonies";
    private static final long IVORY_PRICE = 89_900;
    private static final long PEONY_PRICE = 159_900;

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    OrderExpiry expiry;

    @BeforeEach
    void restock() {
        setStock(IVORY, 16);
        setStock(PEONIES, 6);
    }

    @Test
    void placingAnOrderTakesStockAndEmptiesTheCart() throws Exception {
        String me = shopperWith(IVORY, 2);
        Response placed = place(me, newKey(), order(2 * IVORY_PRICE));

        assertThat(placed.status()).isEqualTo(201);
        assertThat(placed.<String>read("$.status")).isEqualTo("PENDING_PAYMENT");
        assertThat(placed.<Integer>read("$.totalPaise")).isEqualTo(179_800);
        assertThat(stock(IVORY)).isEqualTo(14);
        assertThat(send(me, get("/api/v1/cart")).<Integer>read("$.itemCount")).isZero();
    }

    @Test
    void theSameKeyNeverMakesASecondOrder() throws Exception {
        String me = shopperWith(IVORY, 2);
        String key = newKey();
        String body = order(2 * IVORY_PRICE);
        String number = place(me, key, body).read("$.number");

        Response again = place(me, key, body);
        assertThat(again.status()).isEqualTo(200);
        assertThat(again.<String>read("$.number")).isEqualTo(number);
        assertThat(place(me, key, order(1)).status()).isEqualTo(422);
        assertThat(stock(IVORY)).isEqualTo(14);
    }

    @Test
    void simultaneousRepeatsOfOneRequestMakeOneOrder() throws Exception {
        String me = shopperWith(IVORY, 1);
        String key = newKey();
        String body = order(IVORY_PRICE);
        List<Integer> statuses = together(Collections.nCopies(8, () -> place(me, key, body).status()));

        assertThat(statuses).containsOnly(200, 201).containsOnlyOnce(201);
        assertThat(stock(IVORY)).isEqualTo(15);
    }

    @Test
    void neverSellsMoreThanIsInStock() throws Exception {
        List<Callable<Integer>> buyers = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            String shopper = shopperWith(PEONIES, 1);
            buyers.add(() -> place(shopper, newKey(), order(PEONY_PRICE)).status());
        }
        List<Integer> statuses = together(buyers);

        assertThat(statuses).containsOnly(201, 409);
        assertThat(Collections.frequency(statuses, 201)).isEqualTo(6);
        assertThat(stock(PEONIES)).isZero();
    }

    @Test
    void cartsBuiltInOppositeOrderDoNotDeadlock() throws Exception {
        setStock(IVORY, 100);
        setStock(PEONIES, 100);
        List<Callable<Integer>> buyers = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            String first = i % 2 == 0 ? IVORY : PEONIES;
            String shopper = shopperWith(first, 1);
            add(shopper, i % 2 == 0 ? PEONIES : IVORY, 1);
            buyers.add(() -> place(shopper, newKey(), order(IVORY_PRICE + PEONY_PRICE)).status());
        }

        assertThat(together(buyers)).containsOnly(201);
        assertThat(stock(IVORY)).isEqualTo(88);
        assertThat(stock(PEONIES)).isEqualTo(88);
    }

    @Test
    void aShortageLeavesEverythingAsItWas() throws Exception {
        String me = shopperWith(IVORY, 2);
        add(me, PEONIES, 3);
        setStock(PEONIES, 1);

        Response refused = place(me, newKey(), order(2 * IVORY_PRICE + 3 * PEONY_PRICE));
        assertThat(refused.status()).isEqualTo(409);
        assertThat(stock(IVORY)).isEqualTo(16);
        assertThat(send(me, get("/api/v1/cart")).<Integer>read("$.itemCount")).isEqualTo(5);
    }

    @Test
    void refusesAStalePriceAndBadDetails() throws Exception {
        String me = shopperWith(IVORY, 1);
        assertThat(place(me, newKey(), order(1)).status()).isEqualTo(409);
        assertThat(place(me, newKey(), order(IVORY_PRICE).replace("9876543210", "123")).status()).isEqualTo(400);
        assertThat(place(me, newKey(), order(IVORY_PRICE).replace(tomorrow(), "2000-01-01")).status()).isEqualTo(409);
        assertThat(place(me, "short", order(IVORY_PRICE)).status()).isEqualTo(400);
        assertThat(stock(IVORY)).isEqualTo(16);
    }

    @Test
    void payingIsRecordedOnce() throws Exception {
        String me = shopperWith(IVORY, 1);
        String number = place(me, newKey(), order(IVORY_PRICE)).read("$.number");

        assertThat(pay(me, number, "FAILURE").<String>read("$.order.status")).isEqualTo("PENDING_PAYMENT");
        List<Integer> statuses = together(Collections.nCopies(4, () -> pay(me, number, "SUCCESS").status()));
        assertThat(statuses).containsOnly(200);
        assertThat(jdbc.queryForObject("""
                select count(*) from payments p join orders o on o.id = p.order_id
                where o.number = ? and p.outcome = 'SUCCESS'""", Integer.class, number)).isOne();
    }

    @Test
    void cancellingReturnsTheStockOnce() throws Exception {
        String me = shopperWith(IVORY, 3);
        String number = place(me, newKey(), order(3 * IVORY_PRICE)).read("$.number");

        List<Integer> statuses = together(Collections.nCopies(4,
                () -> send(me, post("/api/v1/orders/" + number + "/cancel")).status()));

        assertThat(statuses).contains(200).isSubsetOf(200, 409);
        assertThat(stock(IVORY)).isEqualTo(16);
        assertThat(pay(me, number, "SUCCESS").status()).isEqualTo(409);
    }

    @Test
    void unpaidOrdersExpireAndReleaseStock() throws Exception {
        String me = shopperWith(IVORY, 2);
        String number = place(me, newKey(), order(2 * IVORY_PRICE)).read("$.number");
        jdbc.update("update orders set expires_at = ? where number = ?",
                Timestamp.from(Instant.now().minusSeconds(1)), number);

        expiry.sweep();
        expiry.sweep();

        assertThat(stock(IVORY)).isEqualTo(16);
        assertThat(send(me, get("/api/v1/orders/" + number)).<String>read("$.status")).isEqualTo("EXPIRED");
        assertThat(pay(me, number, "SUCCESS").status()).isEqualTo(409);
    }

    @Test
    void limitsUnpaidOrders() throws Exception {
        String me = newShopper();
        for (int i = 0; i < 4; i++) {
            add(me, IVORY, 1);
            assertThat(place(me, newKey(), order(IVORY_PRICE)).status()).isEqualTo(i < 3 ? 201 : 409);
        }
    }

    @Test
    void someoneElsesOrderIsNotFound() throws Exception {
        String owner = shopperWith(IVORY, 1);
        String number = place(owner, newKey(), order(IVORY_PRICE)).read("$.number");
        String other = newShopper();

        assertThat(send(other, get("/api/v1/orders/" + number)).status()).isEqualTo(404);
        assertThat(send(other, post("/api/v1/orders/" + number + "/cancel")).status()).isEqualTo(404);
        assertThat(pay(other, number, "SUCCESS").status()).isEqualTo(404);
        assertThat(send(other, get("/api/v1/orders")).<Integer>read("$.length()")).isZero();
        assertThat(mvc.perform(get("/api/v1/orders/" + number)).andReturn().getResponse().getStatus()).isEqualTo(401);
    }

    /** Starts every task at the same moment. */
    private static <T> List<T> together(List<Callable<T>> tasks) throws Exception {
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(tasks.size())) {
            var futures = tasks.stream().map(task -> pool.submit(() -> {
                start.await();
                return task.call();
            })).toList();
            start.countDown();
            List<T> results = new ArrayList<>();
            for (var future : futures) {
                results.add(future.get());
            }
            return results;
        }
    }

    private String newShopper() throws Exception {
        return perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Order Person","email":"%s@example.test","password":"correct-horse-battery"}"""
                .formatted(UUID.randomUUID()))).read("$.accessToken");
    }

    private String shopperWith(String slug, int quantity) throws Exception {
        String token = newShopper();
        add(token, slug, quantity);
        return token;
    }

    private void add(String token, String slug, int quantity) throws Exception {
        assertThat(send(token, json(put("/api/v1/cart/items/" + slug), "{\"quantity\":" + quantity + "}")).status())
                .isEqualTo(200);
    }

    private Response place(String token, String key, String body) throws Exception {
        return send(token, json(post("/api/v1/orders").header("Idempotency-Key", key), body));
    }

    private Response pay(String token, String number, String outcome) throws Exception {
        return send(token, json(post("/api/v1/orders/" + number + "/test-payment"),
                "{\"outcome\":\"" + outcome + "\"}"));
    }

    private static String tomorrow() {
        return java.time.LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")).plusDays(1).toString();
    }

    private String order(long expectedTotal) {
        return """
                {"recipientName":"Sam","phone":"9876543210","addressLine1":"1 Garden Road","city":"Pune",
                 "state":"Maharashtra","pincode":"411001","deliveryDate":"%s","deliverySlot":"MORNING",
                 "expectedTotalPaise":%d}""".formatted(tomorrow(), expectedTotal);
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

    private static String newKey() {
        return UUID.randomUUID().toString();
    }

    private int stock(String slug) {
        return jdbc.queryForObject("select stock from products where slug = ?", Integer.class, slug);
    }

    private void setStock(String slug, int stock) {
        jdbc.update("update products set stock = ? where slug = ?", stock, slug);
    }

    private record Response(int status, String body) {

        <T> T read(String path) {
            return JsonPath.read(body, path);
        }
    }
}
