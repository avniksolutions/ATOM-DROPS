package com.atomdrops.order;

import com.atomdrops.order.OrderDtos.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customer")
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerOrderController {

    private final CartService cart;
    private final OrderService orders;

    public CustomerOrderController(CartService cart, OrderService orders) {
        this.cart = cart;
        this.orders = orders;
    }

    @GetMapping("/cart")
    public CartDto cart(@AuthenticationPrincipal Jwt jwt) {
        return cart.get(user(jwt));
    }

    @PostMapping("/cart/items")
    public CartDto add(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AddToCartRequest req) {
        return cart.add(user(jwt), req.productId(), req.quantity());
    }

    @PutMapping("/cart/items/{productId}")
    public CartDto quantity(@AuthenticationPrincipal Jwt jwt, @PathVariable Long productId, @Valid @RequestBody QuantityRequest req) {
        return cart.setQuantity(user(jwt), productId, req.quantity());
    }

    @DeleteMapping("/cart/items/{productId}")
    public CartDto remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long productId) {
        return cart.remove(user(jwt), productId);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutDto checkout(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CheckoutRequest req) {
        return orders.checkout(user(jwt), req);
    }

    @GetMapping("/orders")
    public List<OrderDto> list(@AuthenticationPrincipal Jwt jwt) {
        return orders.forCustomer(user(jwt));
    }

    @GetMapping("/checkouts/{checkoutId}")
    public CheckoutDto checkout(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID checkoutId) {
        return orders.getCheckout(user(jwt), checkoutId);
    }

    @PostMapping("/orders/{id}/cancel")
    public OrderDto cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return orders.cancel(user(jwt), id);
    }

    private static Long user(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
