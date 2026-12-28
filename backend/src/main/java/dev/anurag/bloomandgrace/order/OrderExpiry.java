package dev.anurag.bloomandgrace.order;

import java.time.Clock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Releases the stock of orders that were not paid in time. It runs every minute, and also
 * before requests that depend on it, since a sleeping server runs no schedules.
 */
@Component
public class OrderExpiry {

    private static final Logger log = LoggerFactory.getLogger(OrderExpiry.class);

    private final OrderRepository orders;
    private final OrderService service;
    private final Clock clock;

    OrderExpiry(OrderRepository orders, OrderService service, Clock clock) {
        this.orders = orders;
        this.service = service;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "PT1M", initialDelayString = "PT1M")
    public void sweep() {
        for (Long id : orders.dueForExpiry(clock.instant())) {
            try {
                // Each in its own transaction, so one failure does not hold back the rest.
                service.expire(id);
            }
            catch (RuntimeException e) {
                log.warn("Could not expire order {}", id, e);
            }
        }
    }

    @Configuration
    @EnableScheduling
    static class Scheduling {
    }
}
