package dev.anurag.bloomandgrace.bouquet;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface WrappingRepository extends JpaRepository<Wrapping, Long> {

    List<Wrapping> findAllByOrderById();
}
