package dev.anurag.bloomandgrace.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthFlowTest {

    private static final String PASSWORD = "correct-horse-battery";

    @Autowired
    MockMvc mvc;

    @Autowired
    RateLimiter limiter;

    @Autowired
    UserRepository users;

    @BeforeEach
    void resetLimits() {
        limiter.clear();
    }

    @Test
    void registerSignsInAndSetsAHardenedCookie() throws Exception {
        String email = newEmail();
        var result = register("  " + email.toUpperCase() + " ", PASSWORD)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andReturn();

        String cookie = result.getResponse().getHeader("Set-Cookie");
        assertThat(cookie).contains("HttpOnly", "Secure", "SameSite=Strict", "Path=/api/v1/auth");
        String token = JsonPath.read(result.getResponse().getContentAsString(), "$.accessToken");

        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
        assertThat(users.findByEmail(email).orElseThrow().getPasswordHash()).doesNotContain(PASSWORD);
    }

    @Test
    void duplicateEmailAndBadInputReturnProblemDetails() throws Exception {
        String email = newEmail();
        register(email, PASSWORD).andExpect(status().isCreated());
        register(email, PASSWORD)
                .andExpect(status().isConflict())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
        register("not-an-email", "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
        register(newEmail(), "é".repeat(40)).andExpect(status().isBadRequest());
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSame() throws Exception {
        String email = newEmail();
        register(email, PASSWORD);
        for (String attempt : new String[] { email, newEmail() }) {
            login(attempt, "wrong-password")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Email or password is incorrect."));
        }
        login(email, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void reusingARefreshTokenRevokesTheWholeFamily() throws Exception {
        Cookie first = cookieOf(register(newEmail(), PASSWORD));
        Cookie second = cookieOf(refresh(first).andExpect(status().isOk()));
        assertThat(second.getValue()).isNotEqualTo(first.getValue());

        refresh(first).andExpect(status().isUnauthorized());
        refresh(second).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesTheRefreshToken() throws Exception {
        Cookie cookie = cookieOf(register(newEmail(), PASSWORD));
        mvc.perform(post("/api/v1/auth/logout").cookie(cookie))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("Max-Age=0")));
        refresh(cookie).andExpect(status().isUnauthorized());
    }

    @Test
    void refreshWithoutACookieIsUnauthorized() throws Exception {
        mvc.perform(post("/api/v1/auth/refresh")).andExpect(status().isUnauthorized());
    }

    @Test
    void repeatedFailuresLockOneAccountOnly() throws Exception {
        String email = newEmail();
        register(email, PASSWORD);
        for (int i = 0; i < 5; i++) {
            login(email, "wrong-password").andExpect(status().isUnauthorized());
        }
        login(email, PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
        login(newEmail(), "wrong-password").andExpect(status().isUnauthorized());
    }

    @Test
    void protectedAndAdminRoutesAreGuarded() throws Exception {
        mvc.perform(get("/api/v1/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer not-a-token"))
                .andExpect(status().isUnauthorized());

        String customer = accessToken(register(newEmail(), PASSWORD));
        mvc.perform(get("/api/v1/admin/anything").header("Authorization", "Bearer " + customer))
                .andExpect(status().isForbidden())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));

        String admin = accessToken(login("admin@example.test", "test-only-admin-password"));
        mvc.perform(get("/api/v1/admin/anything").header("Authorization", "Bearer " + admin))
                .andExpect(status().isNotFound());
    }

    @Test
    void healthIsPublic() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    private static String newEmail() {
        return UUID.randomUUID() + "@example.test";
    }

    private ResultActions register(String email, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"fullName":"Test Person","email":"%s","password":"%s"}""".formatted(email, password)));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"%s"}""".formatted(email, password)));
    }

    private ResultActions refresh(Cookie cookie) throws Exception {
        return mvc.perform(post("/api/v1/auth/refresh").cookie(cookie));
    }

    private static Cookie cookieOf(ResultActions result) {
        return result.andReturn().getResponse().getCookie(AuthController.REFRESH_COOKIE);
    }

    private static String accessToken(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.accessToken");
    }
}
