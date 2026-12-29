package com.atomdrops.product;

import com.atomdrops.user.Tenant;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "products")
@DynamicUpdate // write only changed columns, so editing a product never undoes a stock change made by an order
@Getter
@Setter
public class Product {

    public record Spec(String label, String value) {}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tenant_id", updatable = false)
    private Tenant tenant;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProductCategory category;

    private String brand;

    @Column(nullable = false)
    private String description;

    @Column(nullable = false)
    private long price;

    @Column(name = "original_price")
    private Long originalPrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_grade", nullable = false)
    private ConditionGrade condition;

    @Column(name = "condition_notes")
    private String conditionNotes;

    @Column(nullable = false)
    private boolean refurbished;

    @Column(name = "warranty_months", nullable = false)
    private int warrantyMonths;

    @Column(nullable = false)
    private int stock;

    @Column(nullable = false)
    private String district;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private List<Spec> specs = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProductStatus status = ProductStatus.DRAFT;

    /** Set by an admin through the admin panel; never by the owner. */
    @Column(nullable = false)
    private boolean hidden;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position, id")
    private List<ProductImage> images = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = updatedAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
