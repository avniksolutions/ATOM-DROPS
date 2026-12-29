package com.atomdrops.repair;

import com.atomdrops.auth.AuthDtos;
import com.atomdrops.product.ProductCategory;
import com.atomdrops.user.User;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class RepairDtos {

    private RepairDtos() {}

    /** shopId is optional: without it, every repair shop can send a quote. */
    public record RepairInput(
            Long shopId,
            @NotNull(message = "Choose a category") ProductCategory category,
            @NotBlank(message = "Device name is required") @Size(max = 150) String device,
            @NotBlank(message = "Describe the problem") @Size(max = 2000) String problem,
            @NotBlank(message = "District is required") @Size(max = 60) String district,
            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = AuthDtos.PHONE_REGEX, message = "Enter a valid Bangladeshi phone number (01XXXXXXXXX)") String phone) {}

    public record QuoteInput(
            @NotNull(message = "Price is required") @Min(value = 1, message = "Price must be more than 0") @Max(10_000_000) Long price,
            @NotNull(message = "Number of days is required") @Min(1) @Max(90) Integer days,
            @Size(max = 500) String message) {}

    public record AcceptInput(@NotNull Long quoteId, @NotNull Long expectedPrice) {}

    public record RepairStatusInput(@NotNull RepairStatus status, @Size(max = 500) String note) {}

    public record RepairShopDto(Long id, String name, String district, String expertise, long completed, Instant memberSince) {}

    public record QuoteDto(Long id, Long shopId, String shopName, String shopDistrict, long price, int days, String message) {

        static QuoteDto from(RepairQuote q, User owner) {
            return new QuoteDto(q.getId(), q.getShop().getId(), q.getShop().getName(), owner == null ? null : owner.getDistrict(),
                    q.getPrice(), q.getDays(), q.getMessage());
        }
    }

    public record EventDto(RepairStatus status, String note, Instant createdAt) {}

    /** Name and phone of the other side: filled only after a quote is accepted. */
    public record Contact(String name, String phone) {}

    public record RepairDto(Long id, String number, ProductCategory category, String device, String problem, String district,
                            RepairStatus status, Long price, String requestedShop, Contact contact, List<String> images,
                            List<QuoteDto> quotes, List<EventDto> events, Instant createdAt) {

        /** The customer sees every quote from a shop that is still active. */
        static RepairDto forCustomer(RepairRequest r, Map<Long, User> activeShops) {
            User owner = r.getShop() == null ? null : activeShops.get(r.getShop().getId());
            Contact shop = r.getShop() == null ? null : new Contact(r.getShop().getName(), owner == null ? null : owner.getPhone());
            return of(r, shop, r.getQuotes().stream().filter(q -> activeShops.containsKey(q.getShop().getId()))
                    .map(q -> QuoteDto.from(q, activeShops.get(q.getShop().getId()))).toList());
        }

        /** A shop sees only its own quote, and the customer's contact only once it has the job. */
        static RepairDto forShop(RepairRequest r, Long tenantId) {
            boolean hasJob = r.getShop() != null && r.getShop().getId().equals(tenantId);
            return of(r, hasJob ? new Contact(r.getCustomer().getFullName(), r.getPhone()) : null,
                    r.getQuotes().stream().filter(q -> q.getShop().getId().equals(tenantId)).map(q -> QuoteDto.from(q, null)).toList());
        }

        private static RepairDto of(RepairRequest r, Contact contact, List<QuoteDto> quotes) {
            return new RepairDto(r.getId(), "RP-%06d".formatted(r.getId()), r.getCategory(), r.getDevice(), r.getProblem(),
                    r.getDistrict(), r.getStatus(), r.getPrice(), r.getRequestedShop() == null ? null : r.getRequestedShop().getName(),
                    contact, r.getImages().stream().map(RepairImage::getUrl).toList(), quotes,
                    r.getEvents().stream().map(e -> new EventDto(e.getStatus(), e.getNote(), e.getCreatedAt())).toList(), r.getCreatedAt());
        }
    }
}
