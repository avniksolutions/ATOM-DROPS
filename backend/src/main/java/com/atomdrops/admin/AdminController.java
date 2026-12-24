package com.atomdrops.admin;

import com.atomdrops.admin.AdminDtos.Stats;
import com.atomdrops.admin.AdminDtos.StatusChangeRequest;
import com.atomdrops.user.Role;
import com.atomdrops.user.UserDto;
import com.atomdrops.user.UserStatus;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminUserService service;

    public AdminController(AdminUserService service) {
        this.service = service;
    }

    @GetMapping("/stats")
    public Stats stats() {
        return service.stats();
    }

    @GetMapping("/users")
    public List<UserDto> users(@RequestParam(required = false) Role role,
                               @RequestParam(required = false) UserStatus status,
                               @RequestParam(required = false) String q) {
        return service.list(role, status, q);
    }

    @PatchMapping("/users/{id}/status")
    public UserDto changeStatus(@PathVariable Long id, @Valid @RequestBody StatusChangeRequest req,
                                @AuthenticationPrincipal Jwt jwt) {
        return service.changeStatus(id, req.status(), req.note(), Long.valueOf(jwt.getSubject()));
    }
}
