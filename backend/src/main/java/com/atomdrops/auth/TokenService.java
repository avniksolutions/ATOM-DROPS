package com.atomdrops.auth;

import com.atomdrops.config.AppProperties;
import com.atomdrops.user.User;
import com.atomdrops.user.UserStatus;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

@Service
public class TokenService {

    public static final String ISSUER = "atomdrops";

    private final JwtEncoder encoder;
    private final AppProperties props;
    private final SecureRandom random = new SecureRandom();

    public TokenService(JwtEncoder encoder, AppProperties props) {
        this.encoder = encoder;
        this.props = props;
    }

    /**
     * Short-lived access token. Only an ACTIVE account gets its ROLE_ authority; a pending, rejected or
     * suspended account gets STATUS_x instead, so it cannot reach any role-protected API.
     */
    public String createAccessToken(User u) {
        Instant now = Instant.now();
        String authority = u.getStatus() == UserStatus.ACTIVE ? "ROLE_" + u.getRole().name() : "STATUS_" + u.getStatus().name();
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofMinutes(props.jwt().accessMinutes())))
                .subject(u.getId().toString())
                .claim("email", u.getEmail())
                .claim("role", u.getRole().name())
                .claim("status", u.getStatus().name())
                .claim("authorities", List.of(authority));
        if (u.getTenantId() != null) claims.claim("tenant_id", u.getTenantId());
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }

    public String newRefreshTokenValue() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public Duration refreshLifetime(boolean remember) {
        return Duration.ofDays(remember ? props.jwt().refreshDaysRemember() : props.jwt().refreshDaysSession());
    }

    public static String sha256(String value) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(d);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
