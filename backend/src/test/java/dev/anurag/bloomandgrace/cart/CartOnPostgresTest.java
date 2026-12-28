package dev.anurag.bloomandgrace.cart;

import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** The same cart and wishlist cases against real PostgreSQL, whose locking differs from H2. */
@Testcontainers(disabledWithoutDocker = true)
class CartOnPostgresTest extends CartAndWishlistTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");
}
