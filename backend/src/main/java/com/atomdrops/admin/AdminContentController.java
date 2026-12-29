package com.atomdrops.admin;

import com.atomdrops.admin.AdminDtos.ContentRow;
import com.atomdrops.admin.AdminDtos.HiddenRequest;
import com.atomdrops.product.ProductDtos.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminContentController {

    private final AdminContentService service;

    public AdminContentController(AdminContentService service) {
        this.service = service;
    }

    @GetMapping("/content/{type}")
    public PageResponse<ContentRow> list(@PathVariable ContentType type, @RequestParam(required = false) String q,
                                         @RequestParam(required = false) Boolean hidden, @RequestParam(defaultValue = "0") int page) {
        return service.list(type, q, hidden, page);
    }

    @PatchMapping("/content/{type}/{id}/hidden")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void hide(@PathVariable ContentType type, @PathVariable Long id, @Valid @RequestBody HiddenRequest req) {
        service.setHidden(type, id, req.hidden());
    }

    @DeleteMapping("/content/{type}/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable ContentType type, @PathVariable Long id) {
        service.remove(type, id);
    }

    @DeleteMapping("/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeUser(@PathVariable Long id) {
        service.removeUser(id);
    }
}
