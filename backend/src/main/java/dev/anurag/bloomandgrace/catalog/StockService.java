package dev.anurag.bloomandgrace.catalog;

import java.util.Collection;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * The only way stock changes during ordering. Callers go through products in ascending id
 * order, so two orders can never each hold a row the other is waiting for.
 */
@Service
@Transactional(propagation = Propagation.MANDATORY)
public class StockService {

    private final ProductRepository products;

    StockService(ProductRepository products) {
        this.products = products;
    }

    /** Reads ids only, so that prices are first loaded after the rows are locked. */
    public Set<Long> onSale(Collection<Long> ids) {
        return products.activeIds(ids);
    }

    /** Takes the stock if enough is left. */
    public boolean reserve(long productId, int quantity) {
        return products.takeStock(productId, quantity) == 1;
    }

    public void release(long productId, int quantity) {
        products.returnStock(productId, quantity);
    }
}
