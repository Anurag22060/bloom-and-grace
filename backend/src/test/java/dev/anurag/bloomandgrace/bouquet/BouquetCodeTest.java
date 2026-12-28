package dev.anurag.bloomandgrace.bouquet;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

class BouquetCodeTest {

    @Test
    void theSameChoicesAlwaysGiveTheSameCode() {
        var rose = new BouquetCode.Stem("rose", "red", 5);
        var tulip = new BouquetCode.Stem("tulip", "pink", 3);
        String code = BouquetCode.of("kraft", List.of(tulip, rose)).orElseThrow().format();

        assertThat(code).isEqualTo("byo~kraft~rose-red-5~tulip-pink-3");
        assertThat(BouquetCode.parse(code)).isPresent();
    }

    @Test
    void rejectsOtherSpellingsAndOutOfRangeChoices() {
        for (String code : new String[] { "byo~kraft~tulip-pink-3~rose-red-5", "byo~kraft~rose-red-05",
                "byo~kraft~rose-red-2", "byo~kraft~rose-red-13", "byo~kraft~rose-red-3~rose-red-3",
                "byo~kraft~rose-red-12~rose-pink-12~tulip-red-1", "byo~kraft", "byo~kraft~rose-red-3~",
                "byo~Kraft~rose-red-3", "rose-red-3" }) {
            assertThat(BouquetCode.parse(code)).as(code).isEmpty();
        }
    }
}
