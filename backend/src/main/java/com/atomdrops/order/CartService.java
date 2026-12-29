package com.atomdrops.order;

import com.atomdrops.common.ApiException;
import com.atomdrops.order.OrderDtos.*;
import com.atomdrops.product.MarketplaceService;
import com.atomdrops.product.Product;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CartService {

    private final CartItemRepository cart;
    private final MarketplaceService market;

    public CartService(CartItemRepository cart, MarketplaceService market) {
        this.cart = cart;
        this.market = market;
    }

    @Transactional(readOnly = true)
    public CartDto get(Long userId) {
        List<CartItem> items = cart.findByUserIdOrderByCreatedAtAscIdAsc(userId);
        Set<Long> onSale = market.onSale(items.stream().map(i -> i.getProduct().getId()).toList());
        List<CartLine> lines = items.stream().map(i -> {
            Product p = i.getProduct();
            int max = onSale.contains(p.getId()) ? Math.min(p.getStock(), OrderDtos.MAX_QUANTITY) : 0;
            return new CartLine(p.getId(), p.getName(), OrderDtos.coverOf(p), p.getPrice(), i.getQuantity(), max,
                    p.getTenant().getId(), p.getTenant().getName());
        }).toList();
        return new CartDto(lines, lines.stream().mapToInt(CartLine::quantity).sum(),
                lines.stream().mapToLong(l -> l.price() * l.quantity()).sum());
    }

    /** Adding a product that is already in the cart raises its quantity. */
    public CartDto add(Long userId, Long productId, int quantity) {
        Product p = market.visible(productId);
        CartItem item = cart.findByUserIdAndProductId(userId, productId).orElseGet(() -> new CartItem(userId, p));
        return save(item, item.getQuantity() + quantity);
    }

    public CartDto setQuantity(Long userId, Long productId, int quantity) {
        market.visible(productId);
        CartItem item = cart.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "Product not found."));
        return save(item, quantity);
    }

    public CartDto remove(Long userId, Long productId) {
        cart.findByUserIdAndProductId(userId, productId).ifPresent(cart::delete);
        cart.flush();
        return get(userId);
    }

    private CartDto save(CartItem item, int quantity) {
        if (quantity > OrderDtos.MAX_QUANTITY) {
            throw new ApiException(HttpStatus.CONFLICT, "CART_LIMIT", "You can order up to 10 of one product.");
        }
        if (quantity > item.getProduct().getStock()) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_ENOUGH_STOCK", "The shop does not have that many in stock.");
        }
        item.setQuantity(quantity);
        cart.saveAndFlush(item);
        return get(item.getUserId());
    }
}
