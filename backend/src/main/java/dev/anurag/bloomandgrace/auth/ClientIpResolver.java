package dev.anurag.bloomandgrace.auth;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Reads the caller's address. Only the entries appended by our own proxies are trusted,
 * because a caller can put anything at the start of X-Forwarded-For.
 */
@Component
class ClientIpResolver {

    private final int trustedProxyCount;

    ClientIpResolver(RateLimitProperties properties) {
        this.trustedProxyCount = properties.trustedProxyCount();
    }

    String resolve(HttpServletRequest request) {
        if (trustedProxyCount > 0) {
            List<String> hops = new ArrayList<>();
            for (String header : Collections.list(request.getHeaders("X-Forwarded-For"))) {
                for (String hop : header.split(",")) {
                    hops.add(hop.strip());
                }
            }
            if (hops.size() >= trustedProxyCount) {
                return hops.get(hops.size() - trustedProxyCount);
            }
        }
        return request.getRemoteAddr();
    }
}
