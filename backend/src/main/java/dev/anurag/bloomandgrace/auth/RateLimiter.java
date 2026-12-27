package dev.anurag.bloomandgrace.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import dev.anurag.bloomandgrace.common.RateLimitedException;

/** Fixed-window counters held in memory, which suits a single instance. */
@Component
class RateLimiter {

    private static final int CLEANUP_THRESHOLD = 10_000;

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
    private final RateLimitProperties properties;
    private final Clock clock;

    RateLimiter(RateLimitProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
    }

    void acquire(String key, int limit) {
        Instant now = clock.instant();
        if (windows.size() >= CLEANUP_THRESHOLD) {
            windows.values().removeIf(window -> !window.endsAt().isAfter(now));
        }
        Window window = windows.compute(key, (k, current) -> current == null || !current.endsAt().isAfter(now)
                ? new Window(1, now.plus(properties.window()))
                : new Window(current.count() + 1, current.endsAt()));
        if (window.count() > limit) {
            throw new RateLimitedException(Duration.between(now, window.endsAt()));
        }
    }

    void reset(String key) {
        windows.remove(key);
    }

    void clear() {
        windows.clear();
    }

    private record Window(int count, Instant endsAt) {
    }
}
