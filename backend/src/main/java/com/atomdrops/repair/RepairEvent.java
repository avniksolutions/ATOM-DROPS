package com.atomdrops.repair;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "repair_events")
@Getter
@NoArgsConstructor
public class RepairEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", updatable = false)
    private RepairRequest request;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private RepairStatus status;

    @Column(updatable = false)
    private String note;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    RepairEvent(RepairRequest request, RepairStatus status, String note) {
        this.request = request;
        this.status = status;
        this.note = note;
    }
}
