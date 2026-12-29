package com.atomdrops.product;

import com.atomdrops.product.ProductDtos.*;
import com.atomdrops.security.CurrentShop;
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
        return service.dashboard(CurrentShop.id(jwt));
    }

    @GetMapping("/products")
    public List<ProductSummary> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(CurrentShop.id(jwt));
    }

    @GetMapping("/products/{id}")
    public ProductDetail get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.get(CurrentShop.id(jwt), id);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDetail create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProductRequest req) {
        return service.create(CurrentShop.id(jwt), req);
    }

    @PutMapping("/products/{id}")
    public ProductDetail update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return service.update(CurrentShop.id(jwt), id, req);
    }

    @PatchMapping("/products/{id}/status")
    public ProductDetail status(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return service.setStatus(CurrentShop.id(jwt), id, req.status());
    }

    @PatchMapping("/products/{id}/stock")
    public ProductDetail stock(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody StockRequest req) {
        return service.setStock(CurrentShop.id(jwt), id, req.stock());
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(CurrentShop.id(jwt), id);
    }

    @PostMapping("/products/{id}/images")
    public ProductDetail addImage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestParam MultipartFile file)
            throws IOException {
        return service.addImage(CurrentShop.id(jwt), id, file.getBytes());
    }

    @DeleteMapping("/products/{id}/images/{imageId}")
    public ProductDetail removeImage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long imageId) {
        return service.removeImage(CurrentShop.id(jwt), id, imageId);
    }

    @PostMapping("/products/{id}/images/{imageId}/cover")
    public ProductDetail cover(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long imageId) {
        return service.makeCover(CurrentShop.id(jwt), id, imageId);
    }
}
