package dev.anurag.bloomandgrace.auth;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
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

    private static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    private static ApiException emailTaken() {
        return new ApiException(HttpStatus.CONFLICT, "An account with that email already exists.");
    }
}
