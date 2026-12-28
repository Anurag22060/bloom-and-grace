package dev.anurag.bloomandgrace.catalog;

/** A product as shoppers see it. Stock levels stay private; only availability is shared. */
public record ProductView(String slug, String name, String summary, String description, String category,
        String categoryName, String colour, long pricePaise, boolean inStock, boolean featured, String image,
        PhotoCredit photo) {

    static ProductView of(Product p) {
        PhotoCredit photo = p.getPhotoAuthor() == null ? null
                : new PhotoCredit(p.getPhotoAuthor(), p.getPhotoLicence(), p.getPhotoLicenceUrl(),
                        p.getPhotoSourceUrl());
        return new ProductView(p.getSlug(), p.getName(), p.getSummary(), p.getDescription(),
                p.getCategory().getSlug(), p.getCategory().getName(), p.getColour(), p.getPricePaise(),
                p.getStock() > 0, p.isFeatured(), p.getImagePath(), photo);
    }

    public record PhotoCredit(String author, String licence, String licenceUrl, String sourceUrl) {
    }
}
