package com.atomdrops.repair;

import com.atomdrops.repair.RepairDtos.RepairShopDto;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public list of approved repair shops. */
@RestController
public class RepairShopController {

    private final RepairService repairs;

    public RepairShopController(RepairService repairs) {
        this.repairs = repairs;
    }

    @GetMapping("/api/repair-shops")
    public List<RepairShopDto> shops() {
        return repairs.shops();
    }
}
