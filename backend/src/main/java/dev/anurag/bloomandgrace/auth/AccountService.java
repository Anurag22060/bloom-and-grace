package dev.anurag.bloomandgrace.auth;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import dev.anurag.bloomandgrace.common.ApiException;

@Service
class AccountService {

    /** BCrypt only reads the first 72 bytes of a password. */
    private static final int MAX_PASSWORD_BYTES = 72;

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final Clock clock;
    private final String unknownUserHash;
    private final SecureRandom random = new SecureRandom();

    AccountService(UserRepository users, PasswordEncoder passwords, Clock clock) {
        this.users = users;
        this.passwords = passwords;
        this.clock = clock;
        this.unknownUserHash = passwords.encode("no-account-has-this-password");
    }

    static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    User create(String email, String password, String fullName, Role role) {
        if (tooLong(password)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "That password is too long.");
        }
        String normalized = normalizeEmail(email);
        if (users.existsByEmail(normalized)) {
            throw emailTaken();
        }
        try {
            return users.saveAndFlush(
                    new User(normalized, passwords.encode(password), fullName.strip(), role, clock.instant()));
        }
        catch (DataIntegrityViolationException e) {
            // Two sign-ups for the same address arrived together.
            throw emailTaken();
        }
    }

    User authenticate(String email, String password) {
        User user = users.findByEmail(normalizeEmail(email)).orElse(null);
        // Always run one hash comparison so response time does not reveal whether the account exists.
        String hash = user == null ? unknownUserHash : user.getPasswordHash();
        boolean matches = !tooLong(password) && passwords.matches(password, hash);
        if (user == null || !matches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        }
        return user;
    }

    /**
     * Finds or creates the account for a verified Google identity. An existing password account
     * is never taken over: sign-up does not verify email addresses, so someone else may hold
     * the password.
     */
    User signInWithGoogle(GoogleTokenVerifier.GoogleUser google) {
        User known = users.findByGoogleSubject(google.subject()).orElse(null);
        if (known != null) {
            return known;
        }
        String email = normalizeEmail(google.email());
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "An account with that email already exists. Sign in with its password.");
        }
        String name = google.name() == null || google.name().isBlank() ? email : google.name().strip();
        // Nobody knows this password, so the account can only be opened through Google.
        byte[] unknown = new byte[32];
        random.nextBytes(unknown);
        User user = new User(email, passwords.encode(Base64.getEncoder().encodeToString(unknown)),
                name.substring(0, Math.min(name.length(), 100)), Role.CUSTOMER, clock.instant());
        user.useGoogle(google.subject());
        try {
            return users.saveAndFlush(user);
        }
        catch (DataIntegrityViolationException e) {
            throw emailTaken();
        }
    }

    private static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    private static ApiException emailTaken() {
        return new ApiException(HttpStatus.CONFLICT, "An account with that email already exists.");
    }
}
