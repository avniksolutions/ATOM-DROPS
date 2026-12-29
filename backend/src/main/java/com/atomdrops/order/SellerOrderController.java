package com.atomdrops.order;

import com.atomdrops.order.OrderDtos.*;
import com.atomdrops.security.CurrentShop;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/seller/orders")
@PreAuthorize("hasRole('SELLER')")
public class SellerOrderController {

    private final OrderService orders;

    public SellerOrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping
    public List<OrderDto> list(@AuthenticationPrincipal Jwt jwt) {
        return orders.forShop(CurrentShop.id(jwt));
    }

    @PatchMapping("/{id}/status")
    public OrderDto status(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody OrderStatusRequest req) {
        return orders.setStatus(CurrentShop.id(jwt), id, req.status());
    }
}
