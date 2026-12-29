package com.atomdrops.order;

import com.atomdrops.common.ApiException;
import com.atomdrops.order.OrderDtos.*;
import com.atomdrops.product.MarketplaceService;
import com.atomdrops.product.Product;
import com.atomdrops.product.ProductRepository;
import com.atomdrops.user.Tenant;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class OrderService {

    private final OrderRepository orders;
    private final CartItemRepository cart;
    private final ProductRepository products;
    private final MarketplaceService market;

    public OrderService(OrderRepository orders, CartItemRepository cart, ProductRepository products, MarketplaceService market) {
        this.orders = orders;
        this.cart = cart;
        this.products = products;
        this.market = market;
    }

    /** Turns the whole cart into one order per shop and takes the stock. Either everything succeeds or nothing does. */
    public CheckoutDto checkout(Long customerId, CheckoutRequest req) {
        List<CartItem> items = cart.lockCart(customerId);
        if (items.isEmpty()) throw new ApiException(HttpStatus.CONFLICT, "CART_EMPTY", "Your cart is empty.");

        // Take the stock first, always in the same product order, so two checkouts cannot block each other.
        // The update also locks the product rows, so the price read afterwards cannot change under us.
        List<Long> ids = items.stream().map(i -> i.getProduct().getId()).sorted().toList();
        Map<Long, Integer> quantities = items.stream().collect(Collectors.toMap(i -> i.getProduct().getId(), CartItem::getQuantity));
        for (Long id : ids) {
            if (products.takeStock(id, quantities.get(id)) == 0) {
                throw new ApiException(HttpStatus.CONFLICT, "CART_CHANGED", "A product in your cart is sold out or no longer available.");
            }
        }
        if (market.onSale(ids).size() != ids.size()) {
            throw new ApiException(HttpStatus.CONFLICT, "CART_CHANGED", "A product in your cart is sold out or no longer available.");
        }

        Map<Tenant, List<Product>> byShop = products.findAllById(ids).stream()
                .collect(Collectors.groupingBy(Product::getTenant, LinkedHashMap::new, Collectors.toList()));
        UUID checkoutId = UUID.randomUUID();
        List<Order> created = new ArrayList<>();
        byShop.forEach((shop, shopProducts) -> {
            Order o = new Order();
            o.setCheckoutId(checkoutId);
            o.setCustomerId(customerId);
            o.setTenant(shop);
            o.setRecipientName(req.recipientName().trim());
            o.setPhone(req.phone());
            o.setAddress(req.address().trim());
            o.setDistrict(req.district().trim());
            o.setNote(req.note() == null || req.note().isBlank() ? null : req.note().trim());
            shopProducts.forEach(p -> o.getItems().add(new OrderItem(o, p, quantities.get(p.getId()))));
            o.setTotal(o.getItems().stream().mapToLong(i -> i.getUnitPrice() * i.getQuantity()).sum());
            created.add(o);
        });
        if (created.stream().mapToLong(Order::getTotal).sum() != req.expectedTotal()) {
            throw new ApiException(HttpStatus.CONFLICT, "PRICE_CHANGED", "A price in your cart has changed. Please check the new total.");
        }
        orders.saveAll(created);
        cart.deleteAllInBatch(items);
        return CheckoutDto.from(created);
    }

    @Transactional(readOnly = true)
    public CheckoutDto getCheckout(Long customerId, UUID checkoutId) {
        List<Order> found = orders.findByCheckoutIdAndCustomerIdAndHiddenFalseOrderById(checkoutId, customerId);
        if (found.isEmpty()) throw notFound();
        return CheckoutDto.from(found);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> forCustomer(Long customerId) {
        return orders.findByCustomerIdAndHiddenFalseOrderByCreatedAtDescIdDesc(customerId).stream().map(OrderDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> forShop(Long tenantId) {
        return orders.findByTenantIdAndHiddenFalseOrderByCreatedAtDescIdDesc(tenantId).stream().map(OrderDto::from).toList();
    }

    /** A customer can cancel only until the shop confirms the order. */
    public OrderDto cancel(Long customerId, Long id) {
        Order o = orders.lockForCustomer(id, customerId).orElseThrow(OrderService::notFound);
        if (o.getStatus() != OrderStatus.PENDING) throw badStep();
        return moveTo(o, OrderStatus.CANCELLED);
    }

    public OrderDto setStatus(Long tenantId, Long id, OrderStatus next) {
        Order o = orders.lockForShop(id, tenantId).orElseThrow(OrderService::notFound);
        if (!o.getStatus().sellerCanMoveTo(next)) throw badStep();
        return moveTo(o, next);
    }

    private OrderDto moveTo(Order o, OrderStatus next) {
        o.setStatus(next);
        OrderDto result = OrderDto.from(o);
        if (next == OrderStatus.CANCELLED) {
            o.getItems().stream().filter(i -> i.getProduct() != null)
                    .sorted(Comparator.comparing(i -> i.getProduct().getId()))
                    .forEach(i -> products.returnStock(i.getProduct().getId(), i.getQuantity()));
        }
        return result;
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found.");
    }

    private static ApiException badStep() {
        return new ApiException(HttpStatus.CONFLICT, "ORDER_STATUS", "The order has already moved on. Refresh to see its latest status.");
    }
}
