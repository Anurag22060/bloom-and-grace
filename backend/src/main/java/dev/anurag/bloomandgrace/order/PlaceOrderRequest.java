package dev.anurag.bloomandgrace.order;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** The items are not here: they come from the cart saved on the server. */
record PlaceOrderRequest(
        @NotBlank(message = "Enter who will receive the flowers.") @Size(max = 100) String recipientName,
        @NotNull(message = "Enter a phone number.") @Pattern(regexp = "[6-9]\\d{9}", message = "Enter a 10 digit mobile number.") String phone,
        @NotBlank(message = "Enter the address.") @Size(max = 150) String addressLine1,
        @Size(max = 150) String addressLine2,
        @NotBlank(message = "Enter the city.") @Size(max = 80) String city,
        @NotBlank(message = "Enter the state.") @Size(max = 80) String state,
        @NotNull(message = "Enter a PIN code.") @Pattern(regexp = "[1-9]\\d{5}", message = "Enter a 6 digit PIN code.") String pincode,
        @Size(max = 250, message = "Keep the message under 250 characters.") String giftMessage,
        @NotNull(message = "Choose a delivery date.") LocalDate deliveryDate,
        @NotNull(message = "Choose a delivery time.") DeliverySlot deliverySlot,
        /* What the shopper was shown. The order is refused if the price has changed since. */
        @Positive long expectedTotalPaise) {
}
