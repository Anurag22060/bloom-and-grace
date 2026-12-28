package dev.anurag.bloomandgrace.admin;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.order.OrderAdmin;
import dev.anurag.bloomandgrace.order.OrderStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

@RestController
@RequestMapping("/api/v1/admin/orders")
class AdminOrderController {

    private final OrderAdmin orders;

    AdminOrderController(OrderAdmin orders) {
        this.orders = orders;
    }

    @GetMapping
    OrderAdmin.OrderPage list(@RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") @Min(0) @Max(10_000) int page) {
        orders.expireDue();
        return orders.list(status, page);
    }

    @GetMapping("/{number}")
    OrderAdmin.AdminOrder view(@PathVariable String number) {
        orders.expireDue();
        return orders.view(number);
    }

    @PostMapping("/{number}/status")
    OrderAdmin.AdminOrder move(@PathVariable String number, @Valid @RequestBody StatusChange body) {
        orders.expireDue();
        return orders.move(number, body.status());
    }

    record StatusChange(@NotNull OrderStatus status) {
    }
}
