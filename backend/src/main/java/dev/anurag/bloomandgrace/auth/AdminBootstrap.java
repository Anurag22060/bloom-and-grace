package dev.anurag.bloomandgrace.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Creates the first administrator from the environment. It never changes an existing account. */
@Component
class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private static final int MIN_PASSWORD_LENGTH = 12;

    private final AccountService accounts;
    private final UserRepository users;
    private final String email;
    private final String password;

    AdminBootstrap(AccountService accounts, UserRepository users,
            @Value("${app.admin.email:}") String email, @Value("${app.admin.password:}") String password) {
        this.accounts = accounts;
        this.users = users;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank()) {
            return;
        }
        users.findByEmail(AccountService.normalizeEmail(email)).ifPresentOrElse(existing -> {
            if (existing.getRole() != Role.ADMIN) {
                log.warn("The configured admin email belongs to a customer account; no admin was created.");
            }
        }, () -> {
            if (password.length() < MIN_PASSWORD_LENGTH) {
                throw new IllegalStateException(
                        "APP_ADMIN_PASSWORD must be at least " + MIN_PASSWORD_LENGTH + " characters");
            }
            accounts.create(email, password, "Shop admin", Role.ADMIN);
            log.info("Created the first administrator account.");
        });
    }
}
