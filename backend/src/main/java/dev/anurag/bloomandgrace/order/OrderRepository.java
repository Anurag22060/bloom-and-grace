package dev.anurag.bloomandgrace.order;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface OrderRepository extends JpaRepository<CustomerOrder, Long> {

    Optional<CustomerOrder> findByNumberAndUserId(String number, long userId);

    Optional<CustomerOrder> findByUserIdAndIdempotencyKey(long userId, String idempotencyKey);

    List<CustomerOrder> findTop50ByUserIdOrderByIdDesc(long userId);

    long countByUserIdAndStatus(long userId, OrderStatus status);

    Optional<CustomerOrder> findByNumber(String number);

    Page<CustomerOrder> findByStatus(OrderStatus status, Pageable pageable);

    @Query("select o.id from CustomerOrder o where o.status = 'PENDING_PAYMENT' and o.expiresAt <= :now")
    List<Long> dueForExpiry(Instant now);

    /*
     * Each status change names the status it starts from. When payment, cancellation and
     * expiry race, the database lets exactly one of them through.
     */

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update CustomerOrder o set o.status = :to where o.id = :id and o.status = :from")
    int move(long id, OrderStatus from, OrderStatus to);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update CustomerOrder o set o.status = 'PLACED' where o.id = :id and o.status = 'PENDING_PAYMENT' and o.expiresAt > :now")
    int markPaid(long id, Instant now);
}
