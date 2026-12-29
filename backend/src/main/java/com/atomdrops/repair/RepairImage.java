package com.atomdrops.repair;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "repair_images")
@Getter
@NoArgsConstructor
public class RepairImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", updatable = false)
    private RepairRequest request;

    @Column(nullable = false)
    private String url;

    @Column(name = "storage_key")
    private String storageKey;

    public RepairImage(RepairRequest request, String url, String storageKey) {
        this.request = request;
        this.url = url;
        this.storageKey = storageKey;
    }
}
