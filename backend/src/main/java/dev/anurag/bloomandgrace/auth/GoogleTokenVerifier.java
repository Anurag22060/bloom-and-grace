package dev.anurag.bloomandgrace.auth;

import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

import dev.anurag.bloomandgrace.common.ApiException;

/** Checks that a Google ID token is genuine, current and was issued for this shop. */
@Component
class GoogleTokenVerifier {

    private static final String KEYS = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");

    private final String clientId;
    private final NimbusJwtDecoder decoder;

    GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId.strip();
        // Keys are fetched on first use. Not a bean, so it cannot be mistaken for our own token decoder.
        this.decoder = NimbusJwtDecoder.withJwkSetUri(KEYS).build();
        this.decoder.setJwtValidator(validator(this.clientId));
    }

    static OAuth2TokenValidator<Jwt> validator(String clientId) {
        OAuth2TokenValidator<Jwt> claims = token -> {
            List<String> audience = token.getAudience();
            boolean valid = ISSUERS.contains(token.getClaimAsString("iss"))
                    && audience != null && audience.contains(clientId)
                    && token.getExpiresAt() != null
                    && Boolean.TRUE.equals(token.getClaimAsBoolean("email_verified"))
                    && token.getClaimAsString("email") != null
                    && token.getSubject() != null;
            return valid ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        };
        return new DelegatingOAuth2TokenValidator<>(new JwtTimestampValidator(), claims);
    }

    /** Null when Google sign-in is not set up. */
    String clientId() {
        return clientId.isEmpty() ? null : clientId;
    }

    GoogleUser verify(String credential) {
        if (clientId.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Google sign-in is not available.");
        }
        try {
            Jwt token = decoder.decode(credential);
            return new GoogleUser(token.getSubject(), token.getClaimAsString("email"),
                    token.getClaimAsString("name"));
        }
        catch (JwtException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Google sign-in failed. Please try again.");
        }
    }

    record GoogleUser(String subject, String email, String name) {
    }
}
