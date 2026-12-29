package com.atomdrops.security;

import com.atomdrops.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;

/** The signed-in seller's shop, taken from the access token and never from the request. */
public final class CurrentShop {

    private CurrentShop() {}

    public static Long id(Jwt jwt) {
        if (jwt.getClaim("tenant_id") instanceof Number n) return n.longValue();
        throw new ApiException(HttpStatus.FORBIDDEN, "NO_SHOP", "This account has no shop.");
    }
}
