package com.atomdrops.repair;

import com.atomdrops.user.User;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/** Requests that an admin has hidden are never loaded here. */
public interface RepairRepository extends JpaRepository<RepairRequest, Long> {

    List<RepairRequest> findByCustomerIdAndHiddenFalseOrderByCreatedAtDescIdDesc(Long customerId);

    List<RepairRequest> findByShopIdAndHiddenFalseOrderByCreatedAtDescIdDesc(Long tenantId);

    @Query("""
            select r from RepairRequest r where r.status = com.atomdrops.repair.RepairStatus.OPEN and r.hidden = false
              and (r.requestedShop.id is null or r.requestedShop.id = :tenantId)
            order by r.createdAt desc, r.id desc""")
    List<RepairRequest> findOpenFor(Long tenantId);

    // Every change locks the request first, so a quote, an acceptance and a cancellation cannot cross each other.

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RepairRequest r where r.id = :id and r.customer.id = :customerId and r.hidden = false")
    Optional<RepairRequest> lockForCustomer(Long id, Long customerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RepairRequest r where r.id = :id and r.shop.id = :tenantId and r.hidden = false")
    Optional<RepairRequest> lockForShop(Long id, Long tenantId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select r from RepairRequest r where r.id = :id and r.status = com.atomdrops.repair.RepairStatus.OPEN and r.hidden = false
              and (r.requestedShop.id is null or r.requestedShop.id = :tenantId)""")
    Optional<RepairRequest> lockOpenFor(Long id, Long tenantId);

    /** Approved repair shops, through their owner's account. */
    @Query("""
            select u from User u where u.role = com.atomdrops.user.Role.REPAIRER
              and u.status = com.atomdrops.user.UserStatus.ACTIVE and u.tenantId is not null
            order by u.businessName, u.id""")
    List<User> activeShops();

    interface ShopCount {
        Long getTenantId();

        long getCount();
    }

    @Query("""
            select r.shop.id as tenantId, count(r) as count from RepairRequest r
            where r.status = com.atomdrops.repair.RepairStatus.COMPLETED and r.hidden = false group by r.shop.id""")
    List<ShopCount> countCompleted();
}
