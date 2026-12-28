package dev.anurag.bloomandgrace.cart;

import java.util.List;

import dev.anurag.bloomandgrace.catalog.CatalogLookup;
import dev.anurag.bloomandgrace.catalog.ProductView;

/** A priced cart. Every figure is worked out here from current catalog data. */
record CartView(List<Line> lines, int itemCount, long subtotalPaise) {

    static final int MAX_QUANTITY = 10;
    static final int MAX_LINES = 30;

    static CartView of(List<Line> lines) {
        return new CartView(lines,
                lines.stream().mapToInt(Line::quantity).sum(),
                lines.stream().mapToLong(Line::lineTotalPaise).sum());
    }

    static int maxQuantity(CatalogLookup.Item item) {
        return Math.min(MAX_QUANTITY, item.stock());
    }

    /**
     * A line can ask for more than is left if stock fell after it was added. The total then
     * covers only what could be bought now.
     */
    record Line(ProductView product, int quantity, int maxQuantity, long lineTotalPaise) {

        static Line of(CatalogLookup.Item item, int quantity) {
            int max = CartView.maxQuantity(item);
            return new Line(item.product(), quantity, max, item.product().pricePaise() * Math.min(quantity, max));
        }
    }
}
