package com.atomdrops.repair;

import com.atomdrops.user.Tenant;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "repair_quotes")
@Getter
@Setter
@NoArgsConstructor
public class RepairQuote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", updatable = false)
    private RepairRequest request;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tenant_id", updatable = false)
    private Tenant shop;

    @Column(nullable = false)
    private long price;

    @Column(nullable = false)
    private int days;

    private String message;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public RepairQuote(RepairRequest request, Tenant shop) {
        this.request = request;
        this.shop = shop;
    }
}
