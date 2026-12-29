package com.atomdrops.product;

import com.atomdrops.product.Product.Spec;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public final class ProductDtos {

    private ProductDtos() {}

    public record SpecRequest(@NotBlank @Size(max = 60) String label, @NotBlank @Size(max = 200) String value) {}

    public record ProductRequest(
            @NotBlank(message = "Product name is required") @Size(max = 150) String name,
            @NotNull(message = "Choose a category") ProductCategory category,
            @Size(max = 80) String brand,
            @NotBlank(message = "Description is required") @Size(max = 5000) String description,
            @NotNull(message = "Price is required") @Min(value = 1, message = "Price must be more than 0") @Max(100_000_000) Long price,
            @Min(1) @Max(100_000_000) Long originalPrice,
            @NotNull(message = "Choose a condition") ConditionGrade condition,
            @Size(max = 500) String conditionNotes,
            Boolean refurbished,
            @Min(0) @Max(60) Integer warrantyMonths,
            @NotNull(message = "Stock is required") @Min(0) @Max(100_000) Integer stock,
            @NotBlank(message = "District is required") @Size(max = 60) String district,
            @Size(max = 20) List<@Valid SpecRequest> specs) {}

    public record StatusRequest(@NotNull ProductStatus status) {}

    public record StockRequest(@NotNull @Min(0) @Max(100_000) Integer stock) {}

    public record PageResponse<T>(List<T> items, int page, int totalPages, long total) {}

    public record ImageDto(Long id, String url) {}

    /** What a product card or table row needs. */
    public record ProductSummary(Long id, String name, ProductCategory category, long price, Long originalPrice,
                                 ConditionGrade condition, boolean refurbished, int stock, String district,
                                 ProductStatus status, boolean hidden, String image, String shopName, Instant createdAt) {

        static ProductSummary from(Product p) {
            return new ProductSummary(p.getId(), p.getName(), p.getCategory(), p.getPrice(), p.getOriginalPrice(),
                    p.getCondition(), p.isRefurbished(), p.getStock(), p.getDistrict(), p.getStatus(), p.isHidden(),
                    p.getImages().isEmpty() ? null : p.getImages().getFirst().getUrl(), p.getTenant().getName(),
                    p.getCreatedAt());
        }
    }

    public record ShopDto(Long id, String name, Instant memberSince) {}

    public record ProductDetail(Long id, String name, ProductCategory category, String brand, String description,
                                long price, Long originalPrice, ConditionGrade condition, String conditionNotes,
                                boolean refurbished, int warrantyMonths, int stock, String district, List<Spec> specs,
                                ProductStatus status, List<ImageDto> images, ShopDto shop, Instant createdAt,
                                Instant updatedAt) {

        static ProductDetail from(Product p) {
            return new ProductDetail(p.getId(), p.getName(), p.getCategory(), p.getBrand(), p.getDescription(),
                    p.getPrice(), p.getOriginalPrice(), p.getCondition(), p.getConditionNotes(), p.isRefurbished(),
                    p.getWarrantyMonths(), p.getStock(), p.getDistrict(), List.copyOf(p.getSpecs()), p.getStatus(),
                    p.getImages().stream().map(i -> new ImageDto(i.getId(), i.getUrl())).toList(),
                    new ShopDto(p.getTenant().getId(), p.getTenant().getName(), p.getTenant().getCreatedAt()),
                    p.getCreatedAt(), p.getUpdatedAt());
        }
    }

    public record CategoryStat(ProductCategory category, long products, long units) {}

    public record SellerDashboard(long published, long drafts, long units, long inventoryValue, long lowStock,
                                  long outOfStock, List<CategoryStat> categories, List<ProductSummary> lowStockItems,
                                  List<ProductSummary> recent) {}
}
