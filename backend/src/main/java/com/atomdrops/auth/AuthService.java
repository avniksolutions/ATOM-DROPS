package com.atomdrops.auth;

import com.atomdrops.auth.AuthDtos.GoogleRequest;
import com.atomdrops.auth.AuthDtos.LoginRequest;
import com.atomdrops.auth.AuthDtos.RegisterRequest;
import com.atomdrops.auth.GoogleTokenVerifier.GoogleUser;
import com.atomdrops.common.ApiException;
import com.atomdrops.user.*;
import java.time.Instant;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    /** The result of a successful sign-in: the controller turns refreshToken into an httpOnly cookie. */
    public record Session(String accessToken, UserDto user, String refreshToken, boolean remember) {}

    private final UserRepository users;
    private final TenantRepository tenants;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final GoogleTokenVerifier google;
    private final LoginAttemptService attempts;

    public AuthService(UserRepository users, TenantRepository tenants, RefreshTokenRepository refreshTokens,
                       PasswordEncoder passwordEncoder, TokenService tokens, GoogleTokenVerifier google,
                       LoginAttemptService attempts) {
        this.users = users;
        this.tenants = tenants;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.google = google;
        this.attempts = attempts;
    }

    @Transactional
    public Session register(RegisterRequest req) {
        String email = normalizeEmail(req.email());
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "An account with this email already exists.");
        }
        User u = newUser(req.fullName(), email, req.role(), req.businessName(), req.district(), req.expertise(), req.phone());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        users.save(u);
        return startSession(u, true);
    }

    @Transactional
    public Session login(LoginRequest req, boolean adminPortal, String clientIp) {
        String email = normalizeEmail(req.email());
        String key = clientIp + "|" + email;
        attempts.check(key);

        User u = users.findByEmail(email).orElse(null);
        boolean ok = u != null && u.getPasswordHash() != null && passwordEncoder.matches(req.password(), u.getPasswordHash());
        // On the admin portal a non-admin account looks exactly like a wrong password.
        if (!ok || (adminPortal && u.getRole() != Role.ADMIN)) {
            attempts.fail(key);
            if (u != null && u.getPasswordHash() == null && u.getGoogleId() != null && !adminPortal) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "USE_GOOGLE", "This account uses Google sign-in. Continue with Google.");
            }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Invalid email or password.");
        }
        if (!adminPortal && u.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ADMIN_PORTAL_ONLY", "Admin accounts must sign in from the admin portal.");
        }
        ensureNotSuspended(u);
        attempts.reset(key);
        return startSession(u, req.remember());
    }

    @Transactional
    public Session google(GoogleRequest req) {
        GoogleUser g = google.verify(req.credential());
        String email = normalizeEmail(g.email());

        User u = users.findByGoogleId(g.sub()).or(() -> users.findByEmail(email)).orElse(null);
        if (u == null) {
            Role role = req.role() == null ? Role.CUSTOMER : req.role();
            String name = g.name() == null || g.name().isBlank() ? email.substring(0, email.indexOf('@')) : g.name();
            u = newUser(name, email, role, req.businessName(), req.district(), req.expertise(), req.phone());
            u.setGoogleId(g.sub());
            u.setAvatarUrl(g.picture());
            users.save(u);
        } else {
            if (u.getRole() == Role.ADMIN) {
                throw new ApiException(HttpStatus.FORBIDDEN, "ADMIN_PORTAL_ONLY", "Admin accounts must sign in from the admin portal.");
            }
            ensureNotSuspended(u);
            if (u.getGoogleId() == null) u.setGoogleId(g.sub());   // link Google to an existing email account
            if (u.getAvatarUrl() == null) u.setAvatarUrl(g.picture());
        }
        return startSession(u, true);
    }

    @Transactional
    public Session refresh(String refreshValue) {
        RefreshToken current = findUsable(refreshValue);
        User u = users.findById(current.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "Please sign in again."));
        if (u.getStatus() == UserStatus.SUSPENDED) {
            refreshTokens.revokeAllForUser(u.getId(), Instant.now());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "ACCOUNT_SUSPENDED", "Your account has been suspended.");
        }
        current.setRevokedAt(Instant.now());   // rotation: every refresh token works once
        return issue(u, current.isRemember());
    }

    @Transactional
    public void logout(String refreshValue) {
        if (refreshValue == null || refreshValue.isBlank()) return;
        refreshTokens.findByTokenHash(TokenService.sha256(refreshValue)).ifPresent(t -> t.setRevokedAt(Instant.now()));
    }

    @Transactional(readOnly = true)
    public UserDto me(Long userId) {
        return users.findById(userId).map(UserDto::from)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "Please sign in again."));
    }

    // --- helpers ---

    private User newUser(String fullName, String email, Role role, String businessName, String district,
                         String expertise, String phone) {
        if (role == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ROLE_NOT_ALLOWED", "This account type cannot be created here.");
        }
        User u = new User();
        u.setFullName(fullName.trim());
        u.setEmail(email);
        u.setPhone(blankToNull(phone));
        u.setRole(role);
        u.setDistrict(blankToNull(district));
        if (role == Role.CUSTOMER) {
            u.setStatus(UserStatus.ACTIVE);
        } else {
            String business = blankToNull(businessName);
            if (business == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "BUSINESS_NAME_REQUIRED",
                        role == Role.SELLER ? "Shop name is required." : "Repair shop name is required.");
            }
            if (blankToNull(phone) == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "PHONE_REQUIRED", "Phone number is required for business accounts.");
            }
            Tenant tenant = tenants.save(new Tenant(business, role == Role.SELLER ? TenantType.SHOP : TenantType.REPAIR_CENTER));
            u.setTenantId(tenant.getId());
            u.setBusinessName(business);
            u.setExpertise(role == Role.REPAIRER ? blankToNull(expertise) : null);
            u.setStatus(UserStatus.PENDING);   // waits for admin approval
        }
        return u;
    }

    private Session startSession(User u, boolean remember) {
        u.setLastLoginAt(Instant.now());
        return issue(u, remember);
    }

    private Session issue(User u, boolean remember) {
        String value = tokens.newRefreshTokenValue();
        RefreshToken rt = new RefreshToken();
        rt.setUserId(u.getId());
        rt.setTokenHash(TokenService.sha256(value));
        rt.setRemember(remember);
        rt.setExpiresAt(Instant.now().plus(tokens.refreshLifetime(remember)));
        refreshTokens.save(rt);
        return new Session(tokens.createAccessToken(u), UserDto.from(u), value, remember);
    }

    private RefreshToken findUsable(String value) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "NO_SESSION", "Not signed in.");
        }
        return refreshTokens.findByTokenHash(TokenService.sha256(value)).filter(RefreshToken::isUsable)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "Please sign in again."));
    }

    private static void ensureNotSuspended(User u) {
        if (u.getStatus() == UserStatus.SUSPENDED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_SUSPENDED", "Your account has been suspended. Contact support.");
        }
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
