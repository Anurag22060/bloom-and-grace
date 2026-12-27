package dev.anurag.bloomandgrace.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.common.ApiException;

@Service
class TokenService {

    private final JwtEncoder jwtEncoder;
    private final RefreshTokenRepository refreshTokens;
    private final AuthProperties properties;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    TokenService(JwtEncoder jwtEncoder, RefreshTokenRepository refreshTokens, AuthProperties properties,
            Clock clock) {
        this.jwtEncoder = jwtEncoder;
        this.refreshTokens = refreshTokens;
        this.properties = properties;
        this.clock = clock;
    }

    /** Starts a new token family, one per sign-in. */
    @Transactional
    Session open(User user) {
        return issue(user, UUID.randomUUID());
    }

    /**
     * Swaps a refresh token for a new one. Presenting a token a second time means it was
     * copied, so the whole family is revoked. That revocation has to survive the failure.
     */
    @Transactional(noRollbackFor = ApiException.class)
    Session rotate(String rawToken) {
        Instant now = clock.instant();
        RefreshToken token = refreshTokens.findByTokenHash(hash(rawToken)).orElseThrow(TokenService::expired);
        if (token.getRevokedAt() != null || !token.getExpiresAt().isAfter(now)) {
            throw expired();
        }
        if (refreshTokens.markUsed(token.getId(), now) == 0) {
            refreshTokens.revokeFamily(token.getFamilyId(), now);
            throw expired();
        }
        return issue(token.getUser(), token.getFamilyId());
    }

    @Transactional
    void revoke(String rawToken) {
        refreshTokens.findByTokenHash(hash(rawToken))
                .ifPresent(token -> refreshTokens.revokeFamily(token.getFamilyId(), clock.instant()));
    }

    private Session issue(User user, UUID familyId) {
        Instant now = clock.instant();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        refreshTokens.save(new RefreshToken(user, familyId, hash(refreshToken), now,
                now.plus(properties.refreshTokenTtl())));

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtConfig.ISSUER)
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(properties.accessTokenTtl()))
                .claim("roles", List.of(user.getRole().name()))
                .build();
        String accessToken = jwtEncoder
                .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new Session(accessToken, properties.accessTokenTtl().toSeconds(), refreshToken, UserView.of(user));
    }

    private static ApiException expired() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Your session has ended. Please sign in again.");
    }

    private static String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        }
        catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    record Session(String accessToken, long expiresIn, String refreshToken, UserView user) {
    }
}
