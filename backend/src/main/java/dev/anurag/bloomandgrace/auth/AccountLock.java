package dev.anurag.bloomandgrace.auth;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import dev.anurag.bloomandgrace.common.ApiException;

/** Makes one account's changes take turns, until the surrounding transaction ends. */
@Component
public class AccountLock {

    private final UserRepository users;

    AccountLock(UserRepository users) {
        this.users = users;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void acquire(long userId) {
        users.lockById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "This account no longer exists."));
    }
}
