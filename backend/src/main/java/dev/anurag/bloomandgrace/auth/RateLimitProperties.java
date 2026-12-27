package dev.anurag.bloomandgrace.auth;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app.rate-limit")
record RateLimitProperties(Duration window, int loginPerIp, int loginPerAccount, int registerPerIp,
        int refreshPerIp, int trustedProxyCount) {
}
