package com.atomdrops.repair;

import com.atomdrops.common.ApiException;
import com.atomdrops.repair.RepairDtos.*;
import com.atomdrops.storage.ImageStorage;
import com.atomdrops.storage.ImageStorage.StoredImage;
import com.atomdrops.storage.ImageType;
import com.atomdrops.user.Tenant;
import com.atomdrops.user.TenantRepository;
import com.atomdrops.user.User;
import com.atomdrops.user.UserRepository;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RepairService {

    static final int MAX_IMAGES = 3;

    private final RepairRepository repairs;
    private final TenantRepository tenants;
    private final UserRepository users;
    private final ImageStorage storage;

    public RepairService(RepairRepository repairs, TenantRepository tenants, UserRepository users, ImageStorage storage) {
        this.repairs = repairs;
        this.tenants = tenants;
        this.users = users;
        this.storage = storage;
    }

    // --- everyone ---

    @Transactional(readOnly = true)
    public List<RepairShopDto> shops() {
        Map<Long, Long> completed = repairs.countCompleted().stream()
                .collect(Collectors.toMap(RepairRepository.ShopCount::getTenantId, RepairRepository.ShopCount::getCount));
        return repairs.activeShops().stream().map(u -> new RepairShopDto(u.getTenantId(), u.getBusinessName(), u.getDistrict(),
                u.getExpertise(), completed.getOrDefault(u.getTenantId(), 0L), u.getCreatedAt())).toList();
    }

    // --- customer ---

    public RepairDto create(Long customerId, RepairInput in) {
        RepairRequest r = new RepairRequest();
        if (in.shopId() != null) {
            if (!activeShops().containsKey(in.shopId())) {
                throw new ApiException(HttpStatus.NOT_FOUND, "SHOP_NOT_FOUND", "This repair shop is not available.");
            }
            r.setRequestedShop(tenants.findById(in.shopId()).orElseThrow());
        }
        r.setCustomer(users.getReferenceById(customerId));
        r.setCategory(in.category());
        r.setDevice(in.device().trim());
        r.setProblem(in.problem().trim());
        r.setDistrict(in.district().trim());
        r.setPhone(in.phone());
        r.moveTo(RepairStatus.OPEN, null);
        return RepairDto.forCustomer(repairs.save(r), Map.of());
    }

    public RepairDto addImage(Long customerId, Long id, byte[] data) {
        RepairRequest r = repairs.lockForCustomer(id, customerId).orElseThrow(RepairService::notFound);
        if (r.getStatus() != RepairStatus.OPEN) throw badStep();
        if (r.getImages().size() >= MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOO_MANY_REPAIR_IMAGES", "A repair request can have up to 3 photos.");
        }
        StoredImage stored = storage.save(data, ImageType.detect(data));
        r.getImages().add(new RepairImage(r, stored.url(), stored.key()));
        return RepairDto.forCustomer(r, activeShops());
    }

    @Transactional(readOnly = true)
    public List<RepairDto> forCustomer(Long customerId) {
        Map<Long, User> shops = activeShops();
        return repairs.findByCustomerIdAndHiddenFalseOrderByCreatedAtDescIdDesc(customerId).stream().map(r -> RepairDto.forCustomer(r, shops)).toList();
    }

    public RepairDto accept(Long customerId, Long id, AcceptInput in) {
        RepairRequest r = repairs.lockForCustomer(id, customerId).orElseThrow(RepairService::notFound);
        if (r.getStatus() != RepairStatus.OPEN) throw badStep();
        Map<Long, User> shops = activeShops();
        RepairQuote quote = r.getQuotes().stream()
                .filter(q -> q.getId().equals(in.quoteId()) && shops.containsKey(q.getShop().getId())).findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SHOP_NOT_FOUND", "This repair shop is not available."));
        if (quote.getPrice() != in.expectedPrice()) {
            throw new ApiException(HttpStatus.CONFLICT, "QUOTE_CHANGED", "The shop has changed its quote. Please check the new price.");
        }
        r.setShop(quote.getShop());
        r.setPrice(quote.getPrice());
        r.moveTo(RepairStatus.ACCEPTED, null);
        return RepairDto.forCustomer(r, shops);
    }

    public RepairDto cancel(Long customerId, Long id) {
        RepairRequest r = repairs.lockForCustomer(id, customerId).orElseThrow(RepairService::notFound);
        if (!r.getStatus().customerCanCancel()) throw badStep();
        r.moveTo(RepairStatus.CANCELLED, null);
        return RepairDto.forCustomer(r, activeShops());
    }

    // --- repair shop ---

    @Transactional(readOnly = true)
    public List<RepairDto> openFor(Long tenantId) {
        return repairs.findOpenFor(tenantId).stream().map(r -> RepairDto.forShop(r, tenantId)).toList();
    }

    @Transactional(readOnly = true)
    public List<RepairDto> jobsOf(Long tenantId) {
        return repairs.findByShopIdAndHiddenFalseOrderByCreatedAtDescIdDesc(tenantId).stream().map(r -> RepairDto.forShop(r, tenantId)).toList();
    }

    /** Sends a quote, or replaces the shop's earlier one while the request is still open. */
    public RepairDto quote(Long tenantId, Long id, QuoteInput in) {
        RepairRequest r = repairs.lockOpenFor(id, tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "REPAIR_CLOSED", "This request is no longer open."));
        Tenant shop = tenants.findById(tenantId).orElseThrow();
        RepairQuote quote = r.getQuotes().stream().filter(q -> q.getShop().getId().equals(tenantId)).findFirst().orElseGet(() -> {
            RepairQuote q = new RepairQuote(r, shop);
            r.getQuotes().add(q);
            return q;
        });
        quote.setPrice(in.price());
        quote.setDays(in.days());
        quote.setMessage(blankToNull(in.message()));
        repairs.flush();
        return RepairDto.forShop(r, tenantId);
    }

    public RepairDto setStatus(Long tenantId, Long id, RepairStatusInput in) {
        RepairRequest r = repairs.lockForShop(id, tenantId).orElseThrow(RepairService::notFound);
        if (!r.getStatus().shopCanMoveTo(in.status())) throw badStep();
        String note = blankToNull(in.note());
        if (note == null && (in.status() == RepairStatus.READY || in.status() == RepairStatus.CANCELLED)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOTE_REQUIRED", "Write what was repaired, or why the job is cancelled.");
        }
        r.moveTo(in.status(), note);
        return RepairDto.forShop(r, tenantId);
    }

    // --- helpers ---

    private Map<Long, User> activeShops() {
        return repairs.activeShops().stream().collect(Collectors.toMap(User::getTenantId, Function.identity(), (a, b) -> a));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "REPAIR_NOT_FOUND", "Repair request not found.");
    }

    private static ApiException badStep() {
        return new ApiException(HttpStatus.CONFLICT, "REPAIR_STATUS", "This repair has already moved on. Refresh to see its latest status.");
    }
}
