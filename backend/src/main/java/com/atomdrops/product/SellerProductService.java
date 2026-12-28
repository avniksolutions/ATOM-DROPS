package com.atomdrops.product;

import com.atomdrops.common.ApiException;
import com.atomdrops.product.Product.Spec;
import com.atomdrops.product.ProductDtos.*;
import com.atomdrops.storage.ImageStorage;
import com.atomdrops.storage.ImageStorage.StoredImage;
import com.atomdrops.storage.ImageType;
import com.atomdrops.user.TenantRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Everything here is limited to one tenant: the seller's own shop, taken from the access token. */
@Service
@Transactional
public class SellerProductService {

    static final int MAX_IMAGES = 6;
    static final int LOW_STOCK = 3;

    private final ProductRepository products;
    private final TenantRepository tenants;
    private final ImageStorage storage;

    public SellerProductService(ProductRepository products, TenantRepository tenants, ImageStorage storage) {
        this.products = products;
        this.tenants = tenants;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public List<ProductSummary> list(Long tenantId) {
        return products.findByTenantIdOrderByCreatedAtDesc(tenantId).stream().map(ProductSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductDetail get(Long tenantId, Long id) {
        return ProductDetail.from(own(tenantId, id));
    }

    public ProductDetail create(Long tenantId, ProductRequest req) {
        Product p = new Product();
        p.setTenant(tenants.getReferenceById(tenantId));
        apply(p, req);
        return ProductDetail.from(products.save(p));
    }

    public ProductDetail update(Long tenantId, Long id, ProductRequest req) {
        Product p = own(tenantId, id);
        apply(p, req);
        return ProductDetail.from(products.saveAndFlush(p));
    }

    public ProductDetail setStatus(Long tenantId, Long id, ProductStatus status) {
        Product p = own(tenantId, id);
        if (status == ProductStatus.PUBLISHED && p.getImages().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IMAGE_REQUIRED", "Add at least one photo before publishing.");
        }
        p.setStatus(status);
        return ProductDetail.from(p);
    }

    public ProductDetail setStock(Long tenantId, Long id, int stock) {
        Product p = own(tenantId, id);
        p.setStock(stock);
        return ProductDetail.from(p);
    }

    public void delete(Long tenantId, Long id) {
        Product p = own(tenantId, id);
        List<String> keys = p.getImages().stream().map(ProductImage::getStorageKey).toList();
        products.delete(p);
        products.flush();
        keys.forEach(storage::delete);
    }

    public ProductDetail addImage(Long tenantId, Long id, byte[] data) {
        Product p = own(tenantId, id);
        if (p.getImages().size() >= MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOO_MANY_IMAGES", "A product can have up to 6 photos.");
        }
        StoredImage stored = storage.save(data, ImageType.detect(data));
        int next = p.getImages().stream().mapToInt(ProductImage::getPosition).max().orElse(-1) + 1;
        p.getImages().add(new ProductImage(p, stored.url(), stored.key(), next));
        products.flush();
        return ProductDetail.from(p);
    }

    public ProductDetail removeImage(Long tenantId, Long id, Long imageId) {
        Product p = own(tenantId, id);
        ProductImage image = image(p, imageId);
        if (p.getStatus() == ProductStatus.PUBLISHED && p.getImages().size() == 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IMAGE_REQUIRED", "A published product needs at least one photo.");
        }
        p.getImages().remove(image);
        products.flush();
        storage.delete(image.getStorageKey());
        return ProductDetail.from(p);
    }

    public ProductDetail makeCover(Long tenantId, Long id, Long imageId) {
        Product p = own(tenantId, id);
        ProductImage cover = image(p, imageId);
        p.getImages().remove(cover);
        p.getImages().addFirst(cover);
        for (int i = 0; i < p.getImages().size(); i++) p.getImages().get(i).setPosition(i);
        return ProductDetail.from(p);
    }

    @Transactional(readOnly = true)
    public SellerDashboard dashboard(Long tenantId) {
        List<Product> all = products.findByTenantIdOrderByCreatedAtDesc(tenantId);
        Map<ProductCategory, List<Product>> byCategory = all.stream().collect(Collectors.groupingBy(Product::getCategory));
        List<CategoryStat> categories = byCategory.entrySet().stream()
                .map(e -> new CategoryStat(e.getKey(), e.getValue().size(), units(e.getValue())))
                .sorted(Comparator.comparingLong(CategoryStat::products).reversed().thenComparing(CategoryStat::category))
                .toList();
        List<ProductSummary> low = all.stream().filter(p -> p.getStock() <= LOW_STOCK)
                .sorted(Comparator.comparingInt(Product::getStock)).limit(5).map(ProductSummary::from).toList();
        long published = all.stream().filter(p -> p.getStatus() == ProductStatus.PUBLISHED).count();
        return new SellerDashboard(published, all.size() - published, units(all),
                all.stream().mapToLong(p -> p.getPrice() * p.getStock()).sum(),
                all.stream().filter(p -> p.getStock() > 0 && p.getStock() <= LOW_STOCK).count(),
                all.stream().filter(p -> p.getStock() == 0).count(),
                categories, low, all.stream().limit(5).map(ProductSummary::from).toList());
    }

    private static long units(List<Product> list) {
        return list.stream().mapToLong(Product::getStock).sum();
    }

    private Product own(Long tenantId, Long id) {
        return products.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "Product not found."));
    }

    private static ProductImage image(Product p, Long imageId) {
        return p.getImages().stream().filter(i -> i.getId().equals(imageId)).findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "Photo not found."));
    }

    private static void apply(Product p, ProductRequest r) {
        if (r.originalPrice() != null && r.originalPrice() <= r.price()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ORIGINAL_PRICE", "The original price must be higher than the selling price.");
        }
        p.setName(r.name().trim());
        p.setCategory(r.category());
        p.setBrand(blankToNull(r.brand()));
        p.setDescription(r.description().trim());
        p.setPrice(r.price());
        p.setOriginalPrice(r.originalPrice());
        p.setCondition(r.condition());
        p.setConditionNotes(blankToNull(r.conditionNotes()));
        p.setRefurbished(Boolean.TRUE.equals(r.refurbished()));
        p.setWarrantyMonths(r.warrantyMonths() == null ? 0 : r.warrantyMonths());
        p.setStock(r.stock());
        p.setDistrict(r.district().trim());
        p.setSpecs(r.specs() == null ? new ArrayList<>()
                : r.specs().stream().map(s -> new Spec(s.label().trim(), s.value().trim())).collect(Collectors.toCollection(ArrayList::new)));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
