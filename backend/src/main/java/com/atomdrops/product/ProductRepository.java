package com.atomdrops.product;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    /** The only way sellers load a product: a product of another shop looks like it does not exist. */
    Optional<Product> findByIdAndTenantId(Long id, Long tenantId);

    List<Product> findByTenantIdOrderByCreatedAtDesc(Long tenantId);

    @Override
    @EntityGraph(attributePaths = "tenant")
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    /** Checks and lowers the stock in one step, so the last item cannot be sold twice. Returns 0 when there is not enough. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Product p set p.stock = p.stock - :quantity where p.id = :id and p.stock >= :quantity")
    int takeStock(Long id, int quantity);

    @Modifying(flushAutomatically = true)
    @Query("update Product p set p.stock = p.stock + :quantity where p.id = :id")
    int returnStock(Long id, int quantity);

    interface CategoryCount {
        ProductCategory getCategory();

        long getCount();
    }

    @Query("""
            select p.category as category, count(p) as count from Product p
            where p.status = com.atomdrops.product.ProductStatus.PUBLISHED and p.stock > 0 and p.hidden = false
              and exists (select 1 from User u where u.tenantId = p.tenant.id
                          and u.role = com.atomdrops.user.Role.SELLER and u.status = com.atomdrops.user.UserStatus.ACTIVE)
            group by p.category""")
    List<CategoryCount> countVisibleByCategory();
}
