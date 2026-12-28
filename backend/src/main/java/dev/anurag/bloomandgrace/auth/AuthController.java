package dev.anurag.bloomandgrace.auth;

import java.time.Duration;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.common.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {

    static final String REFRESH_COOKIE = "refresh_token";
    private static final String COOKIE_PATH = "/api/v1/auth";

    private final AccountService accounts;
    private final TokenService tokens;
    private final RateLimiter limiter;
    private final ClientIpResolver clientIp;
    private final RateLimitProperties limits;
    private final AuthProperties properties;
    private final GoogleTokenVerifier google;

    AuthController(AccountService accounts, TokenService tokens, RateLimiter limiter, ClientIpResolver clientIp,
            RateLimitProperties limits, AuthProperties properties, GoogleTokenVerifier google) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.limiter = limiter;
        this.clientIp = clientIp;
        this.limits = limits;
        this.properties = properties;
        this.google = google;
    }

    @PostMapping("/register")
    ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest body, HttpServletRequest request) {
        limiter.acquire("register:" + clientIp.resolve(request), limits.registerPerIp());
        User user = accounts.create(body.email(), body.password(), body.fullName(), Role.CUSTOMER);
        return respond(HttpStatus.CREATED, tokens.open(user));
    }

    @PostMapping("/login")
    ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request) {
        limiter.acquire("login-ip:" + clientIp.resolve(request), limits.loginPerIp());
        String accountKey = "login-account:" + AccountService.normalizeEmail(body.email());
        limiter.acquire(accountKey, limits.loginPerAccount());
        User user = accounts.authenticate(body.email(), body.password());
        limiter.reset(accountKey);
        return respond(HttpStatus.OK, tokens.open(user));
    }

    /** The client ID is public: the browser needs it to show Google's button. */
    @GetMapping("/google")
    GoogleConfig googleConfig() {
        return new GoogleConfig(google.clientId());
    }

    @PostMapping("/google")
    ResponseEntity<AuthResponse> google(@Valid @RequestBody GoogleRequest body, HttpServletRequest request) {
        limiter.acquire("login-ip:" + clientIp.resolve(request), limits.loginPerIp());
        User user = accounts.signInWithGoogle(google.verify(body.credential()));
        return respond(HttpStatus.OK, tokens.open(user));
    }

    @PostMapping("/refresh")
    ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken, HttpServletRequest request) {
        limiter.acquire("refresh:" + clientIp.resolve(request), limits.refreshPerIp());
        if (refreshToken == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "You are not signed in.");
        }
        return respond(HttpStatus.OK, tokens.rotate(refreshToken));
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        if (refreshToken != null) {
            tokens.revoke(refreshToken);
        }
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO).toString())
                .build();
    }

    private ResponseEntity<AuthResponse> respond(HttpStatus status, TokenService.Session session) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE,
                        cookie(session.refreshToken(), properties.refreshTokenTtl()).toString())
                .body(new AuthResponse(session.accessToken(), session.expiresIn(), session.user()));
    }

    private ResponseCookie cookie(String value, Duration maxAge) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(properties.cookieSecure())
                .sameSite("Strict")
                .path(COOKIE_PATH)
                .maxAge(maxAge)
                .build();
    }

    record RegisterRequest(
            @NotBlank(message = "Enter your name.") @Size(max = 100, message = "Name is too long.") String fullName,
            @NotBlank(message = "Enter your email.") @Email(message = "Enter a valid email.") @Size(max = 254) String email,
            @NotBlank(message = "Enter a password.") @Size(min = 8, max = 72, message = "Use 8 to 72 characters.") String password) {

        RegisterRequest {
            email = email == null ? null : email.strip();
        }
    }

    record LoginRequest(
            @NotBlank(message = "Enter your email.") @Size(max = 254) String email,
            @NotBlank(message = "Enter your password.") @Size(max = 200) String password) {

        LoginRequest {
            email = email == null ? null : email.strip();
        }
    }

    record GoogleRequest(@NotBlank @Size(max = 4096) String credential) {
    }

    record GoogleConfig(String clientId) {
    }

    record AuthResponse(String accessToken, long expiresIn, UserView user) {
    }
}
