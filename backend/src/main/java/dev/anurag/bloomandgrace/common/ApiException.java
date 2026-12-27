package dev.anurag.bloomandgrace.common;

import org.springframework.http.HttpStatus;

/** A failure that maps directly to an HTTP status with a message safe to show the caller. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}
