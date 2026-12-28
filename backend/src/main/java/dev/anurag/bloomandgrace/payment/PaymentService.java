package dev.anurag.bloomandgrace.payment;

import java.time.Clock;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.auth.AccountLock;
import dev.anurag.bloomandgrace.common.ApiException;
import dev.anurag.bloomandgrace.order.OrderService;
import dev.anurag.bloomandgrace.order.OrderView;

@Service
class PaymentService {

    private final PaymentRepository payments;
    private final OrderService orders;
    private final AccountLock accountLock;
    private final Clock clock;

    PaymentService(PaymentRepository payments, OrderService orders, AccountLock accountLock, Clock clock) {
        this.payments = payments;
        this.orders = orders;
        this.accountLock = accountLock;
        this.clock = clock;
    }

    @Transactional
    Result pay(long userId, String number, Payment.Outcome outcome) {
        // Two clicks on "pay" take turns, so only one payment is recorded.
        accountLock.acquire(userId);
        OrderView order = orders.view(userId, number);
        if (order.status().equals("PLACED")) {
            return new Result(Payment.Outcome.SUCCESS, order);
        }
        if (!order.status().equals("PENDING_PAYMENT")) {
            throw new ApiException(HttpStatus.CONFLICT, "This order can no longer be paid for.");
        }
        if (outcome == Payment.Outcome.SUCCESS) {
            order = orders.markPaid(userId, number);
        }
        String reference = "TEST-" + UUID.randomUUID().toString().substring(0, 18).toUpperCase(Locale.ROOT);
        payments.save(new Payment(orders.id(userId, number), reference, outcome, order.totalPaise(), clock.instant()));
        return new Result(outcome, order);
    }

    record Result(Payment.Outcome outcome, OrderView order) {
    }
}
