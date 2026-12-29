package com.atomdrops.order;

import com.atomdrops.auth.AuthDtos;
import com.atomdrops.product.Product;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class OrderDtos {

    static final int MAX_QUANTITY = 10;

    private OrderDtos() {}

    public record AddToCartRequest(@NotNull Long productId, @NotNull @Min(1) @Max(MAX_QUANTITY) Integer quantity) {}

    public record QuantityRequest(@NotNull @Min(1) @Max(MAX_QUANTITY) Integer quantity) {}

    /** maxQuantity is 0 when the product can no longer be bought. */
    public record CartLine(Long productId, String name, String image, long price, int quantity, int maxQuantity,
                           Long shopId, String shopName) {}

    public record CartDto(List<CartLine> items, int count, long total) {}

    public record CheckoutRequest(
            @NotBlank(message = "Name is required") @Size(max = 120) String recipientName,
            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = AuthDtos.PHONE_REGEX, message = "Enter a valid Bangladeshi phone number (01XXXXXXXXX)") String phone,
            @NotBlank(message = "Address is required") @Size(max = 300) String address,
            @NotBlank(message = "District is required") @Size(max = 60) String district,
            @Size(max = 300) String note,
            @NotNull Long expectedTotal) {}

    public record OrderStatusRequest(@NotNull OrderStatus status) {}

    public record OrderLine(Long productId, String name, String image, long unitPrice, int quantity) {

        static OrderLine from(OrderItem i) {
            Product p = i.getProduct();
            return new OrderLine(p == null ? null : p.getId(), i.getProductName(), p == null ? null : coverOf(p),
                    i.getUnitPrice(), i.getQuantity());
        }
    }

    public record OrderDto(Long id, String number, UUID checkoutId, OrderStatus status, PaymentStatus paymentStatus,
                           long total, String shopName, String recipientName, String phone, String address,
                           String district, String note, List<OrderLine> items, Instant createdAt) {

        static OrderDto from(Order o) {
            return new OrderDto(o.getId(), "AD-%06d".formatted(o.getId()), o.getCheckoutId(), o.getStatus(),
                    o.getPaymentStatus(), o.getTotal(), o.getTenant().getName(), o.getRecipientName(), o.getPhone(),
                    o.getAddress(), o.getDistrict(), o.getNote(), o.getItems().stream().map(OrderLine::from).toList(),
                    o.getCreatedAt());
        }
    }

    public record CheckoutDto(UUID checkoutId, long total, List<OrderDto> orders) {

        static CheckoutDto from(List<Order> orders) {
            return new CheckoutDto(orders.getFirst().getCheckoutId(), orders.stream().mapToLong(Order::getTotal).sum(),
                    orders.stream().map(OrderDto::from).toList());
        }
    }

    static String coverOf(Product p) {
        return p.getImages().isEmpty() ? null : p.getImages().getFirst().getUrl();
    }
}
