package com.atomdrops.user;

import java.time.Instant;

/** What the API exposes about a user. Never contains the password hash or Google id. */
public record UserDto(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        UserStatus status,
        Long tenantId,
        String businessName,
        String district,
        String expertise,
        String avatarUrl,
        String reviewNote,
        boolean hasPassword,
        boolean googleLinked,
        Instant createdAt,
        Instant lastLoginAt) {

    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole(), u.getStatus(),
                u.getTenantId(), u.getBusinessName(), u.getDistrict(), u.getExpertise(), u.getAvatarUrl(),
                u.getReviewNote(), u.getPasswordHash() != null, u.getGoogleId() != null, u.getCreatedAt(),
                u.getLastLoginAt());
    }
}
