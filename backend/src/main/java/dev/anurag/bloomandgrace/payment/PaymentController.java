package dev.anurag.bloomandgrace.payment;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.order.OrderExpiry;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

@RestController
class PaymentController {

    private final PaymentService payments;
    private final OrderExpiry expiry;

    PaymentController(PaymentService payments, OrderExpiry expiry) {
        this.payments = payments;
        this.expiry = expiry;
    }

    /** TEST MODE: the caller chooses the outcome. No money moves and no card is asked for. */
    @PostMapping("/api/v1/orders/{number}/test-payment")
    PaymentService.Result pay(@AuthenticationPrincipal Jwt jwt, @PathVariable String number,
            @Valid @RequestBody TestPayment body) {
        expiry.sweep();
        return payments.pay(Long.parseLong(jwt.getSubject()), number, body.outcome());
    }

    record TestPayment(@NotNull Payment.Outcome outcome) {
    }
}
