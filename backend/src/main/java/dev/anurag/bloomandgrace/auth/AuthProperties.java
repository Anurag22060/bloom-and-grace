package dev.anurag.bloomandgrace.auth;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app.auth")
record AuthProperties(String jwtSecret, boolean generateSecretIfMissing, Duration accessTokenTtl,
        Duration refreshTokenTtl, boolean cookieSecure) {
}
