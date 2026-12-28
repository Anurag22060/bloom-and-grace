package dev.anurag.bloomandgrace.bouquet;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface StemRepository extends JpaRepository<StemOption, Long> {

    List<StemOption> findAllByOrderById();

    @Modifying(flushAutomatically = true)
    @Query("update StemOption s set s.stock = s.stock - :quantity where s.kind = :kind and s.colour = :colour and s.stock >= :quantity")
    int takeStock(String kind, String colour, int quantity);

    @Modifying(flushAutomatically = true)
    @Query("update StemOption s set s.stock = s.stock + :quantity where s.kind = :kind and s.colour = :colour")
    void returnStock(String kind, String colour, int quantity);
}
