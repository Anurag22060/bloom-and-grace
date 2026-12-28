package dev.anurag.bloomandgrace.bouquet;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.anurag.bloomandgrace.common.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/bouquet")
class BouquetController {

    private final BouquetService bouquets;
    private final StemRepository stems;
    private final WrappingRepository wrappings;

    BouquetController(BouquetService bouquets, StemRepository stems, WrappingRepository wrappings) {
        this.bouquets = bouquets;
        this.stems = stems;
        this.wrappings = wrappings;
    }

    @GetMapping("/options")
    Options options() {
        return new Options(
                stems.findAllByOrderById().stream()
                        .map(s -> new StemView(s.kind, s.colour, s.name, s.pricePaise, s.stock > 0))
                        .toList(),
                wrappings.findAllByOrderById().stream()
                        .map(w -> new WrappingView(w.code, w.name, w.hex, w.pricePaise))
                        .toList(),
                BouquetCode.MIN_STEMS, BouquetCode.MAX_STEMS, BouquetCode.MAX_PER_STEM, BouquetCode.MAX_KINDS);
    }

    @PostMapping("/quote")
    Quote quote(@Valid @RequestBody QuoteRequest body) {
        BouquetService.Priced priced = BouquetCode.of(body.wrapping(), body.stems())
                .flatMap(bouquets::price)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                        "Choose between " + BouquetCode.MIN_STEMS + " and " + BouquetCode.MAX_STEMS
                                + " stems from the flowers on offer."));
        return new Quote(priced.product().slug(), priced.product().summary(), priced.product().pricePaise(),
                priced.available() > 0);
    }

    record QuoteRequest(@NotBlank String wrapping,
            @NotNull @Size(max = BouquetCode.MAX_KINDS) List<BouquetCode.@NotNull Stem> stems) {
    }

    record Quote(String code, String summary, long pricePaise, boolean available) {
    }

    record Options(List<StemView> stems, List<WrappingView> wrappings, int minStems, int maxStems, int maxPerStem,
            int maxKinds) {
    }

    record StemView(String kind, String colour, String name, long pricePaise, boolean inStock) {
    }

    record WrappingView(String code, String name, String hex, long pricePaise) {
    }
}
