package com.atomdrops.auth;

import com.atomdrops.user.Role;
import com.atomdrops.user.UserDto;
import jakarta.validation.constraints.*;

public final class AuthDtos {

    private AuthDtos() {}

    public static final String PHONE_REGEX = "^$|^01[3-9]\\d{8}$";
    public static final String PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).+$";

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") @Size(max = 190) String email,
            @Pattern(regexp = PHONE_REGEX, message = "Enter a valid Bangladeshi phone number (01XXXXXXXXX)") String phone,
            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 72, message = "Password must be 8-72 characters")
            @Pattern(regexp = PASSWORD_REGEX, message = "Password must contain a letter and a number") String password,
            @NotNull(message = "Choose an account type") Role role,
            @Size(max = 150) String businessName,
            @Size(max = 60) String district,
            @Size(max = 150) String expertise) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required") String email,
            @NotBlank(message = "Password is required") String password,
            Boolean rememberMe) {

        public boolean remember() {
            return Boolean.TRUE.equals(rememberMe);
        }
    }

    /** credential = the ID token from Google Identity Services. Role etc. are only used when a new account is created. */
    public record GoogleRequest(
            @NotBlank String credential,
            Role role,
            @Size(max = 150) String businessName,
            @Size(max = 60) String district,
            @Size(max = 150) String expertise,
            @Pattern(regexp = PHONE_REGEX, message = "Enter a valid Bangladeshi phone number (01XXXXXXXXX)") String phone) {}

    public record AuthResponse(String accessToken, UserDto user) {}

    public record ConfigResponse(String googleClientId) {}
}
