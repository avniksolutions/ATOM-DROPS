package com.atomdrops.repair;

import com.atomdrops.repair.RepairDtos.*;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/customer/repairs")
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerRepairController {

    private final RepairService repairs;

    public CustomerRepairController(RepairService repairs) {
        this.repairs = repairs;
    }

    @GetMapping
    public List<RepairDto> list(@AuthenticationPrincipal Jwt jwt) {
        return repairs.forCustomer(user(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RepairDto create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody RepairInput in) {
        return repairs.create(user(jwt), in);
    }

    @PostMapping("/{id}/images")
    public RepairDto addImage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestParam MultipartFile file) throws IOException {
        return repairs.addImage(user(jwt), id, file.getBytes());
    }

    @PostMapping("/{id}/accept")
    public RepairDto accept(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody AcceptInput in) {
        return repairs.accept(user(jwt), id, in);
    }

    @PostMapping("/{id}/cancel")
    public RepairDto cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return repairs.cancel(user(jwt), id);
    }

    private static Long user(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
