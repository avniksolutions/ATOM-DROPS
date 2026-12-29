package com.atomdrops.order;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/** Orders are only ever loaded for their own customer or their own shop, and never while an admin has hidden them. */
public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByCustomerIdAndHiddenFalseOrderByCreatedAtDescIdDesc(Long customerId);

    List<Order> findByCheckoutIdAndCustomerIdAndHiddenFalseOrderById(UUID checkoutId, Long customerId);

    List<Order> findByTenantIdAndHiddenFalseOrderByCreatedAtDescIdDesc(Long tenantId);

    /** Locked, so two simultaneous status changes cannot both return the stock. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id and o.customerId = :customerId and o.hidden = false")
    Optional<Order> lockForCustomer(Long id, Long customerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id and o.tenant.id = :tenantId and o.hidden = false")
    Optional<Order> lockForShop(Long id, Long tenantId);
}
