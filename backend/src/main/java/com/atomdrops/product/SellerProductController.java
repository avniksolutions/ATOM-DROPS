package com.atomdrops.product;

import com.atomdrops.common.ApiException;
import com.atomdrops.product.ProductDtos.*;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/seller")
@PreAuthorize("hasRole('SELLER')")
public class SellerProductController {

    private final SellerProductService service;

    public SellerProductController(SellerProductService service) {
        this.service = service;
    }

    @GetMapping("/dashboard")
    public SellerDashboard dashboard(@AuthenticationPrincipal Jwt jwt) {
        return service.dashboard(tenant(jwt));
    }

    @GetMapping("/products")
    public List<ProductSummary> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(tenant(jwt));
    }

    @GetMapping("/products/{id}")
    public ProductDetail get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.get(tenant(jwt), id);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDetail create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProductRequest req) {
        return service.create(tenant(jwt), req);
    }

    @PutMapping("/products/{id}")
    public ProductDetail update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return service.update(tenant(jwt), id, req);
    }

    @PatchMapping("/products/{id}/status")
    public ProductDetail status(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return service.setStatus(tenant(jwt), id, req.status());
    }

    @PatchMapping("/products/{id}/stock")
    public ProductDetail stock(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody StockRequest req) {
        return service.setStock(tenant(jwt), id, req.stock());
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(tenant(jwt), id);
    }

    @PostMapping("/products/{id}/images")
    public ProductDetail addImage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestParam MultipartFile file)
            throws IOException {
        return service.addImage(tenant(jwt), id, file.getBytes());
    }

    @DeleteMapping("/products/{id}/images/{imageId}")
    public ProductDetail removeImage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long imageId) {
        return service.removeImage(tenant(jwt), id, imageId);
    }

    @PostMapping("/products/{id}/images/{imageId}/cover")
    public ProductDetail cover(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long imageId) {
        return service.makeCover(tenant(jwt), id, imageId);
    }

    private static Long tenant(Jwt jwt) {
        Long id = jwt.getClaim("tenant_id") instanceof Number n ? n.longValue() : null;
        if (id == null) throw new ApiException(HttpStatus.FORBIDDEN, "NO_SHOP", "This account has no shop.");
        return id;
    }
}
