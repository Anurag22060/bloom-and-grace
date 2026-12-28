package dev.anurag.bloomandgrace.order;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.springframework.stereotype.Component;

/** Delivery days are calendar days in India, whatever the server's own time zone. */
@Component
class DeliveryCalendar {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final int DAYS_AHEAD = 14;

    private final Clock clock;

    DeliveryCalendar(Clock clock) {
        this.clock = clock;
    }

    /** Tomorrow onwards. */
    List<LocalDate> openDates() {
        LocalDate today = LocalDate.now(clock.withZone(ZONE));
        return today.plusDays(1).datesUntil(today.plusDays(DAYS_AHEAD + 1)).toList();
    }
}
