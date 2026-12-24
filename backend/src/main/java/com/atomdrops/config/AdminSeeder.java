package com.atomdrops.config;

import com.atomdrops.user.Role;
import com.atomdrops.user.User;
import com.atomdrops.user.UserRepository;
import com.atomdrops.user.UserStatus;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the first platform admin from app.admin.* when no admin exists. Admins cannot sign up. */
@Component
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties props;

    public AdminSeeder(UserRepository users, PasswordEncoder passwordEncoder, AppProperties props) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.props = props;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.ADMIN)) return;
        AppProperties.Admin a = props.admin();
        if (isBlank(a.email()) || isBlank(a.password())) {
            log.warn("No admin account exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set, so none was created.");
            return;
        }
        if (a.password().length() < 10) {
            throw new IllegalStateException("ADMIN_PASSWORD must be at least 10 characters.");
        }
        User admin = new User();
        admin.setFullName(a.name());
        admin.setEmail(a.email().trim().toLowerCase(Locale.ROOT));
        admin.setPasswordHash(passwordEncoder.encode(a.password()));
        admin.setRole(Role.ADMIN);
        admin.setStatus(UserStatus.ACTIVE);
        users.save(admin);
        log.info("Created platform admin {}", admin.getEmail());
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
