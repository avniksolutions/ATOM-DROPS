package com.atomdrops.admin;

import com.atomdrops.admin.AdminDtos.Stats;
import com.atomdrops.auth.RefreshTokenRepository;
import com.atomdrops.common.ApiException;
import com.atomdrops.user.*;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserService {

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;

    public AdminUserService(UserRepository users, RefreshTokenRepository refreshTokens) {
        this.users = users;
        this.refreshTokens = refreshTokens;
    }

    @Transactional(readOnly = true)
    public Stats stats() {
        return new Stats(users.countByStatus(UserStatus.PENDING), users.countByRole(Role.CUSTOMER),
                users.countByRole(Role.SELLER), users.countByRole(Role.REPAIRER),
                users.countByStatus(UserStatus.SUSPENDED), users.count());
    }

    @Transactional(readOnly = true)
    public List<UserDto> list(Role role, UserStatus status, String q) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return users.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .filter(u -> u.getRole() != Role.ADMIN)
                .filter(u -> role == null || u.getRole() == role)
                .filter(u -> status == null || u.getStatus() == status)
                .filter(u -> needle.isEmpty() || contains(u.getFullName(), needle) || contains(u.getEmail(), needle)
                        || contains(u.getBusinessName(), needle) || contains(u.getPhone(), needle))
                .limit(500)
                .map(UserDto::from)
                .toList();
    }

    /** Approve (ACTIVE), reject (REJECTED), suspend (SUSPENDED) or reactivate (ACTIVE) a non-admin account. */
    @Transactional
    public UserDto changeStatus(Long id, UserStatus target, String note, Long adminId) {
        User u = users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User not found."));
        if (u.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ADMIN_PROTECTED", "Admin accounts cannot be changed here.");
        }
        if (target == UserStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_STATUS", "An account cannot be moved back to review.");
        }
        if (target == UserStatus.REJECTED && u.getStatus() != UserStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_STATUS", "Only accounts under review can be rejected.");
        }
        String cleanNote = note == null || note.isBlank() ? null : note.trim();
        if ((target == UserStatus.REJECTED || target == UserStatus.SUSPENDED) && cleanNote == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOTE_REQUIRED", "Please give a reason.");
        }
        u.setStatus(target);
        u.setReviewNote(target == UserStatus.ACTIVE ? null : cleanNote);
        u.setReviewedBy(adminId);
        u.setReviewedAt(Instant.now());
        if (target == UserStatus.SUSPENDED) {
            refreshTokens.revokeAllForUser(u.getId(), Instant.now());   // sign them out everywhere
        }
        return UserDto.from(u);
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needle);
    }
}
