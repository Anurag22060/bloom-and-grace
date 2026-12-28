package dev.anurag.bloomandgrace.order;

import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** The same ordering and concurrency cases against real PostgreSQL. */
@Testcontainers(disabledWithoutDocker = true)
class OrderOnPostgresTest extends OrderTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");
}
