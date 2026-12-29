package com.atomdrops.repair;

import com.atomdrops.product.ProductCategory;
import com.atomdrops.user.Tenant;
import com.atomdrops.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "repair_requests")
@Getter
@Setter
public class RepairRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", updatable = false)
    private User customer;

    /** Set when the customer asked one shop; null when every repair shop may send a quote. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requested_tenant_id", updatable = false)
    private Tenant requestedShop;

    /** The shop whose quote was accepted. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tenant_id")
    private Tenant shop;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProductCategory category;

    @Column(nullable = false)
    private String device;

    @Column(nullable = false)
    private String problem;

    @Column(nullable = false)
    private String district;

    @Column(nullable = false)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RepairStatus status;

    private Long price;

    /** Set by an admin through the admin panel; never by the owner. */
    @Column(nullable = false)
    private boolean hidden;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
    @OrderBy("id")
    private List<RepairImage> images = new ArrayList<>();

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
    @OrderBy("price, id")
    private List<RepairQuote> quotes = new ArrayList<>();

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
    @OrderBy("id")
    private List<RepairEvent> events = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** The only way to change the status, so the repair log is always complete. */
    void moveTo(RepairStatus next, String note) {
        status = next;
        events.add(new RepairEvent(this, next, note));
    }

    @PrePersist
    void onCreate() {
        createdAt = updatedAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
