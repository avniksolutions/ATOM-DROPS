package com.atomdrops.product;

import com.atomdrops.product.ProductDtos.*;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

/** Public catalogue: no login needed. */
@RestController
@RequestMapping("/api/products")
public class MarketplaceController {

    private final MarketplaceService service;

    public MarketplaceController(MarketplaceService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<ProductSummary> search(MarketplaceService.Filter filter,
                                               @RequestParam(required = false) String sort,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "12") int size) {
        return service.search(filter, sort, page, size);
    }

    @GetMapping("/categories")
    public Map<ProductCategory, Long> categories() {
        return service.categories();
    }

    @GetMapping("/{id}")
    public ProductDetail get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping("/{id}/similar")
    public List<ProductSummary> similar(@PathVariable Long id) {
        return service.similar(id);
    }
}
