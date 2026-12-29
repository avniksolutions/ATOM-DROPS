package com.atomdrops.product;

import com.atomdrops.common.ApiException;
import com.atomdrops.product.ProductDtos.*;
import com.atomdrops.user.Role;
import com.atomdrops.user.User;
import com.atomdrops.user.UserStatus;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The public side: published, in-stock products of active sellers. */
@Service
@Transactional(readOnly = true)
public class MarketplaceService {

    public record Filter(String q, ProductCategory category, ConditionGrade condition, String district, Long minPrice,
                         Long maxPrice, Boolean refurbished) {}

    private final ProductRepository products;

    public MarketplaceService(ProductRepository products) {
        this.products = products;
    }

    public PageResponse<ProductSummary> search(Filter f, String sort, int page, int size) {
        Sort order = switch (sort == null ? "" : sort) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.desc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        };
        PageRequest request = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 48), order);
        Page<Product> result = products.findAll(matching(f, null), request);
        return new PageResponse<>(result.map(ProductSummary::from).getContent(), result.getNumber(),
                result.getTotalPages(), result.getTotalElements());
    }

    public ProductDetail get(Long id) {
        return ProductDetail.from(visible(id));
    }

    public List<ProductSummary> similar(Long id) {
        Product p = visible(id);
        Filter sameCategory = new Filter(null, p.getCategory(), null, null, null, null, null);
        return products.findAll(matching(sameCategory, id), PageRequest.of(0, 4, Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(ProductSummary::from).getContent();
    }

    public Map<ProductCategory, Long> categories() {
        Map<ProductCategory, Long> counts = new LinkedHashMap<>();
        products.countVisibleByCategory().forEach(c -> counts.put(c.getCategory(), c.getCount()));
        return counts;
    }

    /** A sold-out product keeps its page (shared links still work) but is left out of search results. */
    public Product visible(Long id) {
        Specification<Product> spec = (root, query, cb) ->
                cb.and(cb.equal(root.get("id"), id), published(root, query, cb));
        return products.findOne(spec)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "Product not found."));
    }

    /** Which of these products are still published by an active shop. Stock is not checked here. */
    public Set<Long> onSale(Collection<Long> ids) {
        if (ids.isEmpty()) return Set.of();
        Specification<Product> spec = (root, query, cb) -> cb.and(root.get("id").in(ids), published(root, query, cb));
        return products.findAll(spec).stream().map(Product::getId).collect(Collectors.toSet());
    }

    private static Specification<Product> matching(Filter f, Long excludeId) {
        return (root, query, cb) -> {
            List<Predicate> all = new ArrayList<>();
            all.add(published(root, query, cb));
            all.add(cb.greaterThan(root.get("stock"), 0));
            if (f.q() != null && !f.q().isBlank()) {
                String like = likePattern(f.q());
                all.add(cb.or(cb.like(cb.lower(root.get("name")), like, '\\'),
                        cb.like(cb.lower(root.get("brand")), like, '\\'),
                        cb.like(cb.lower(root.get("description")), like, '\\')));
            }
            if (f.category() != null) all.add(cb.equal(root.get("category"), f.category()));
            if (f.condition() != null) all.add(cb.equal(root.get("condition"), f.condition()));
            if (f.district() != null && !f.district().isBlank()) all.add(cb.equal(root.get("district"), f.district()));
            if (f.minPrice() != null) all.add(cb.ge(root.get("price"), f.minPrice()));
            if (f.maxPrice() != null) all.add(cb.le(root.get("price"), f.maxPrice()));
            if (Boolean.TRUE.equals(f.refurbished())) all.add(cb.isTrue(root.get("refurbished")));
            if (excludeId != null) all.add(cb.notEqual(root.get("id"), excludeId));
            return cb.and(all.toArray(Predicate[]::new));
        };
    }

    /** Published, not hidden by an admin, and from a shop whose owner is still active: suspending a seller hides all of their products. */
    private static Predicate published(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        Subquery<Long> owner = query.subquery(Long.class);
        Root<User> u = owner.from(User.class);
        owner.select(u.get("id")).where(
                cb.equal(u.get("tenantId"), root.get("tenant").get("id")),
                cb.equal(u.get("role"), Role.SELLER),
                cb.equal(u.get("status"), UserStatus.ACTIVE));
        return cb.and(cb.equal(root.get("status"), ProductStatus.PUBLISHED), cb.isFalse(root.get("hidden")), cb.exists(owner));
    }

    /** "50%" must search for a percent sign, not act as a wildcard. */
    static String likePattern(String q) {
        String escaped = q.trim().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
