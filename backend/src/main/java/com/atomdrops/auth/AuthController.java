package com.atomdrops.auth;

import com.atomdrops.auth.AuthDtos.*;
import com.atomdrops.config.AppProperties;
import com.atomdrops.user.UserDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    static final String REFRESH_COOKIE = "ad_refresh";
    private static final String COOKIE_PATH = "/api/auth";

    private final AuthService auth;
    private final AppProperties props;

    public AuthController(AuthService auth, AppProperties props) {
        this.auth = auth;
        this.props = props;
    }

    @GetMapping("/config")
    public ConfigResponse config() {
        return new ConfigResponse(props.google().enabled() ? props.google().clientId() : null);
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return withCookie(auth.register(req));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        return withCookie(auth.login(req, false, http.getRemoteAddr()));
    }

    /** Separate entry point used only by the admin portal (/admin/login). */
    @PostMapping("/admin/login")
    public ResponseEntity<AuthResponse> adminLogin(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        return withCookie(auth.login(req, true, http.getRemoteAddr()));
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> google(@Valid @RequestBody GoogleRequest req) {
        return withCookie(auth.google(req));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refresh) {
        return withCookie(auth.refresh(refresh));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refresh) {
        auth.logout(refresh);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO).toString()).build();
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return auth.me(Long.valueOf(jwt.getSubject()));
    }

    private ResponseEntity<AuthResponse> withCookie(AuthService.Session s) {
        // "Remember me" keeps the cookie for 30 days; otherwise it is a browser-session cookie.
        ResponseCookie c = cookie(s.refreshToken(), s.remember() ? Duration.ofDays(props.jwt().refreshDaysRemember()) : null);
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, c.toString()).body(new AuthResponse(s.accessToken(), s.user()));
    }

    private ResponseCookie cookie(String value, Duration maxAge) {
        ResponseCookie.ResponseCookieBuilder b = ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(props.cookie().secure())
                .sameSite(props.cookie().sameSite())
                .path(COOKIE_PATH);
        if (maxAge != null) b.maxAge(maxAge);
        return b.build();
    }
}
