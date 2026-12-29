package com.atomdrops.repair;

import com.atomdrops.repair.RepairDtos.*;
import com.atomdrops.security.CurrentShop;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/repairer/repairs")
@PreAuthorize("hasRole('REPAIRER')")
public class RepairerController {

    private final RepairService repairs;

    public RepairerController(RepairService repairs) {
        this.repairs = repairs;
    }

    @GetMapping("/open")
    public List<RepairDto> open(@AuthenticationPrincipal Jwt jwt) {
        return repairs.openFor(CurrentShop.id(jwt));
    }

    @GetMapping
    public List<RepairDto> jobs(@AuthenticationPrincipal Jwt jwt) {
        return repairs.jobsOf(CurrentShop.id(jwt));
    }

    @PutMapping("/{id}/quote")
    public RepairDto quote(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody QuoteInput in) {
        return repairs.quote(CurrentShop.id(jwt), id, in);
    }

    @PatchMapping("/{id}/status")
    public RepairDto status(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody RepairStatusInput in) {
        return repairs.setStatus(CurrentShop.id(jwt), id, in);
    }
}
