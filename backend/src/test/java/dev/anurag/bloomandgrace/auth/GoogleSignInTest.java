package dev.anurag.bloomandgrace.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = { "app.rate-limit.login-per-ip=10000", "app.rate-limit.register-per-ip=10000" })
class GoogleSignInTest {

    @Autowired
    MockMvc mvc;

    /* Stands in for Google, which tests must not call. */
    @MockitoBean
    GoogleTokenVerifier google;

    @Test
    void aNewPersonGetsOneAccountThatTheyReturnTo() throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        identify("subject-" + email, email);

        String first = signIn(200);
        String second = signIn(200);

        assertThat(JsonPath.<String>read(first, "$.user.role")).isEqualTo("CUSTOMER");
        assertThat(JsonPath.<Integer>read(second, "$.user.id")).isEqualTo(JsonPath.<Integer>read(first, "$.user.id"));
    }

    @Test
    void anExistingPasswordAccountIsNotTakenOver() throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"fullName":"First Owner","email":"%s","password":"correct-horse-battery"}""".formatted(email)));
        identify("subject-" + email, email);

        signIn(409);
    }

    @Test
    void theClientIdCanBeReadWithoutSigningIn() throws Exception {
        when(google.clientId()).thenReturn("shop-client-id");

        var response = mvc.perform(get("/api/v1/auth/google")).andReturn().getResponse();

        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(JsonPath.<String>read(response.getContentAsString(), "$.clientId")).isEqualTo("shop-client-id");
    }

    @Test
    void onlyTokensIssuedByGoogleForThisShopPass() {
        var validator = GoogleTokenVerifier.validator("shop");

        assertThat(validator.validate(token("https://accounts.google.com", "shop", true, 60)).hasErrors()).isFalse();
        assertThat(validator.validate(token("https://evil.example", "shop", true, 60)).hasErrors()).isTrue();
        assertThat(validator.validate(token("accounts.google.com", "other-app", true, 60)).hasErrors()).isTrue();
        assertThat(validator.validate(token("accounts.google.com", "shop", false, 60)).hasErrors()).isTrue();
        assertThat(validator.validate(token("accounts.google.com", "shop", true, -600)).hasErrors()).isTrue();
    }

    private static Jwt token(String issuer, String audience, boolean verified, long secondsLeft) {
        Instant now = Instant.now();
        return Jwt.withTokenValue("t").header("alg", "RS256").claim("iss", issuer).audience(List.of(audience))
                .subject("123").claim("email", "a@example.test").claim("email_verified", verified)
                .issuedAt(now.minusSeconds(3600)).expiresAt(now.plusSeconds(secondsLeft)).build();
    }

    private void identify(String subject, String email) {
        when(google.verify(anyString())).thenReturn(new GoogleTokenVerifier.GoogleUser(subject, email, "Google Person"));
    }

    private String signIn(int expected) throws Exception {
        var response = mvc.perform(post("/api/v1/auth/google").contentType(MediaType.APPLICATION_JSON)
                .content("{\"credential\":\"from-google\"}")).andReturn().getResponse();
        assertThat(response.getStatus()).isEqualTo(expected);
        return response.getContentAsString();
    }
}
