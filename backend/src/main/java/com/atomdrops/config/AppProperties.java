package com.atomdrops.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cookie cookie, Cors cors, Google google, Admin admin,
                            Cloudinary cloudinary, String uploadsDir, boolean demoData) {

    public record Cloudinary(String cloudName, String apiKey, String apiSecret) {
        public boolean enabled() {
            return !blank(cloudName) && !blank(apiKey) && !blank(apiSecret);
        }

        private static boolean blank(String s) {
            return s == null || s.isBlank();
        }
    }

    public record Jwt(String secret, int accessMinutes, int refreshDaysRemember, int refreshDaysSession) {}

    public record Cookie(boolean secure, String sameSite) {}

    public record Cors(List<String> origins) {}

    public record Google(String clientId) {
        public boolean enabled() {
            return clientId != null && !clientId.isBlank();
        }
    }

    public record Admin(String email, String password, String name) {}
}
