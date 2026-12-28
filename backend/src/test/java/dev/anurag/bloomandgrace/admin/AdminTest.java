package dev.anurag.bloomandgrace.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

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
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import com.jayway.jsonpath.JsonPath;

/** Has its own database, because it rewrites the catalog that other tests rely on. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.rate-limit.register-per-ip=10000",
        "app.rate-limit.login-per-ip=10000",
        "spring.datasource.url=jdbc:h2:mem:admin;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=15000" })
class AdminTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    RequestMappingHandlerMapping requestMappingHandlerMapping;

    String admin;

    @BeforeEach
    void signIn() throws Exception {
        admin = perform(json(post("/api/v1/auth/login"), """
                {"email":"admin@example.test","password":"test-only-admin-password"}""")).read("$.accessToken");
    }

    /** Walks every mapped admin route, so a new one cannot be left open by mistake. */
    @Test
    void everyAdminRouteIsClosedToOthers() throws Exception {
        String customer = newShopper();
        int checked = 0;
        for (var mapping : requestMappingHandlerMapping.getHandlerMethods().keySet()) {
            for (String pattern : mapping.getPatternValues()) {
                if (!pattern.startsWith("/api/v1/admin")) {
                    continue;
                }
                for (var method : mapping.getMethodsCondition().getMethods()) {
                    String url = pattern.replaceAll("\\{[^}]+}", "x");
                    var anonymous = org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                            .request(method.asHttpMethod(), url);
                    var signedIn = org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                            .request(method.asHttpMethod(), url);
                    assertThat(perform(anonymous).status()).as(method + " " + url).isEqualTo(401);
                    assertThat(send(customer, signedIn).status()).as(method + " " + url).isEqualTo(403);
                    checked++;
                }
            }
        }
        assertThat(checked).isGreaterThanOrEqualTo(16);
    }

    @Test
    void aProductCanBeAddedChangedAndHidden() throws Exception {
        var created = send(admin, json(post("/api/v1/admin/products"),
                "{\"stock\":4,\"product\":" + form("Test Bloom " + UUID.randomUUID(), 50_000, true) + "}"));
        assertThat(created.status()).isEqualTo(201);
        String slug = created.read("$.slug");
        assertThat(created.<String>read("$.image")).isEqualTo("/photos/ivory-roses");
        assertThat(perform(get("/api/v1/products/" + slug)).<Integer>read("$.pricePaise")).isEqualTo(50_000);

        // Orders may have taken stock since the form was opened; saving must not put it back.
        jdbc.update("update products set stock = 1 where slug = ?", slug);
        var updated = send(admin, json(put("/api/v1/admin/products/" + slug), form("Renamed Bloom", 60_000, true)));
        assertThat(updated.<String>read("$.slug")).isEqualTo(slug);
        assertThat(jdbc.queryForObject("select stock from products where slug = ?", Integer.class, slug)).isOne();

        assertThat(send(admin, delete("/api/v1/admin/products/" + slug)).status()).isEqualTo(204);
        assertThat(perform(get("/api/v1/products/" + slug)).status()).isEqualTo(404);
        assertThat(send(admin, get("/api/v1/admin/products/" + slug)).<Boolean>read("$.active")).isFalse();
    }

    @Test
    void stockIsAdjustedAndNeverGoesNegative() throws Exception {
        int before = send(admin, get("/api/v1/admin/products/ivory-roses")).read("$.stock");

        assertThat(adjust("/api/v1/admin/products/ivory-roses/stock", 5).<Integer>read("$.stock")).isEqualTo(before + 5);
        assertThat(adjust("/api/v1/admin/products/ivory-roses/stock", -1000).status()).isEqualTo(409);
        assertThat(adjust("/api/v1/admin/stems/rose-red/stock", -200).<Integer>read("$.stock")).isZero();
        assertThat(adjust("/api/v1/admin/stems/rose-red/stock", -1).status()).isEqualTo(409);
        assertThat(adjust("/api/v1/admin/stems/rose-blue/stock", 1).status()).isEqualTo(404);
    }

    @Test
    void categoriesInUseCannotBeDeleted() throws Exception {
        String name = "Seasonal " + UUID.randomUUID();
        String body = "{\"name\":\"" + name + "\",\"description\":\"For now.\",\"position\":9}";
        String slug = send(admin, json(post("/api/v1/admin/categories"), body)).read("$.slug");

        assertThat(send(admin, json(post("/api/v1/admin/categories"), body)).status()).isEqualTo(409);
        assertThat(send(admin, delete("/api/v1/admin/categories/roses")).status()).isEqualTo(409);
        assertThat(send(admin, delete("/api/v1/admin/categories/" + slug)).status()).isEqualTo(204);
    }

    @Test
    void refusesBadInput() throws Exception {
        for (String body : new String[] { form("", 50_000, true), form("x", 0, true),
                form("Fine", 50_000, true).replace("\"pink\"", "\"blue\""), form("!!!", 50_000, true) }) {
            assertThat(send(admin, json(post("/api/v1/admin/products"), "{\"stock\":1,\"product\":" + body + "}"))
                    .status()).as(body).isEqualTo(400);
        }
        assertThat(send(admin, get("/api/v1/admin/orders?status=NOPE")).status()).isEqualTo(400);
    }

    @Test
    void ordersMoveForwardOneStepAtATime() throws Exception {
        String number = paidOrder();

        assertThat(move(number, "DELIVERED").status()).isEqualTo(409);
        for (String status : new String[] { "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED" }) {
            assertThat(move(number, status).<String>read("$.order.status")).isEqualTo(status);
        }
        assertThat(move(number, "CANCELLED").status()).isEqualTo(409);
        assertThat(send(admin, get("/api/v1/admin/orders/" + number)).<List<String>>read("$.order.history[*].status"))
                .containsExactly("PENDING_PAYMENT", "PLACED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED");
        assertThat(send(admin, get("/api/v1/admin/orders?status=DELIVERED")).<List<String>>read("$.items[*].number"))
                .contains(number);
    }

    @Test
    void cancellingAnOrderReturnsItsStock() throws Exception {
        int before = jdbc.queryForObject("select stock from products where slug = 'velvet-red-roses'", Integer.class);
        String number = paidOrder();

        assertThat(move(number, "CANCELLED").<String>read("$.order.status")).isEqualTo("CANCELLED");
        assertThat(move(number, "CANCELLED").status()).isEqualTo(409);
        assertThat(jdbc.queryForObject("select stock from products where slug = 'velvet-red-roses'", Integer.class))
                .isEqualTo(before);
    }

    private String paidOrder() throws Exception {
        String me = newShopper();
        send(me, json(put("/api/v1/cart/items/velvet-red-roses"), "{\"quantity\":1}"));
        String date = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(1).toString();
        String number = send(me, json(post("/api/v1/orders").header("Idempotency-Key", UUID.randomUUID().toString()), """
                {"recipientName":"Sam","phone":"9876543210","addressLine1":"1 Garden Road","city":"Pune",
                 "state":"Maharashtra","pincode":"411001","deliveryDate":"%s","deliverySlot":"MORNING",
                 "expectedTotalPaise":89900}""".formatted(date))).read("$.number");
        send(me, json(post("/api/v1/orders/" + number + "/test-payment"), "{\"outcome\":\"SUCCESS\"}"));
        return number;
    }

    private static String form(String name, long price, boolean active) {
        return """
                {"name":"%s","category":"roses","summary":"A test.","description":"A test flower.",
                 "colour":"pink","pricePaise":%d,"featured":false,"active":%b,"photoFrom":"ivory-roses"}"""
                .formatted(name, price, active);
    }

    private Response adjust(String url, int change) throws Exception {
        return send(admin, json(post(url), "{\"change\":" + change + "}"));
    }

    private Response move(String number, String status) throws Exception {
        return send(admin, json(post("/api/v1/admin/orders/" + number + "/status"),
                "{\"status\":\"" + status + "\"}"));
    }

    private String newShopper() throws Exception {
        return perform(json(post("/api/v1/auth/register"), """
                {"fullName":"Some Shopper","email":"%s@example.test","password":"correct-horse-battery"}"""
                .formatted(UUID.randomUUID()))).read("$.accessToken");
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
