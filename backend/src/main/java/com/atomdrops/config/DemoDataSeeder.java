package com.atomdrops.config;

import com.atomdrops.product.*;
import com.atomdrops.product.Product.Spec;
import com.atomdrops.user.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Demo shops and products for presentations. Runs only with DEMO_DATA=true and an empty catalogue.
 * The demo sellers have no password, so nobody can log in as them.
 */
@Component
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final ProductRepository products;
    private final TenantRepository tenants;
    private final UserRepository users;
    private final Map<String, Tenant> shops = new HashMap<>();

    public DemoDataSeeder(ProductRepository products, TenantRepository tenants, UserRepository users) {
        this.products = products;
        this.tenants = tenants;
        this.users = users;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (products.count() > 0) return;
        add(8, "Home Mart BD", "Khulna", "Samsung Refrigerator 340L", ProductCategory.HOME_APPLIANCES, "Samsung", 32000, 58000L, ConditionGrade.GOOD, false, 3, 2,
                "Frost-free double-door refrigerator with a digital inverter compressor. Cools evenly and runs quietly.", "Light scratches on the left side panel.",
                "Capacity", "340 L", "Type", "Frost-free");
        add(7, "Game Zone BD", "Dhaka", "PlayStation 5 Console", ProductCategory.GAMING, "Sony", 65000, 78000L, ConditionGrade.EXCELLENT, false, 6, 4,
                "Disc edition with one DualSense controller and all original cables. Tested with several games.", null,
                "Storage", "825 GB SSD", "Edition", "Disc");
        add(6, "Furniture Hub", "Dhaka", "Office Chair Premium", ProductCategory.FURNITURE, null, 8500, 15000L, ConditionGrade.GOOD, false, 0, 12,
                "Ergonomic mesh chair with adjustable height and lumbar support, from an office clearance.", "Minor wear on the armrests.",
                "Material", "Mesh and steel", "Max load", "120 kg");
        add(5, "Photo Pro BD", "Rajshahi", "Canon EOS 700D Camera", ProductCategory.CAMERAS, "Canon", 28000, 52000L, ConditionGrade.GOOD, false, 3, 1,
                "DSLR with an 18-55mm kit lens, battery, charger and bag. A great first camera.", "Small mark near the grip. The lens is clean.",
                "Sensor", "18 MP APS-C", "Lens", "18-55mm");
        add(4, "PC World BD", "Dhaka", "Dell Laptop i7 16GB", ProductCategory.LAPTOPS, "Dell", 68500, 115000L, ConditionGrade.GOOD, false, 6, 5,
                "Business laptop with a comfortable keyboard and a fast SSD. Battery backup is about 5 hours.", "Light marks on the lid.",
                "Processor", "Intel Core i7", "RAM", "16 GB", "Storage", "512 GB SSD");
        add(3, "Galaxy Mart", "Sylhet", "Samsung Galaxy S22", ProductCategory.SMARTPHONES, "Samsung", 38000, 82000L, ConditionGrade.GOOD, false, 3, 6,
                "Official set with box and cable. Bright 120 Hz display and an excellent camera.", "Hairline scratch on the back glass.",
                "Storage", "128 GB", "RAM", "8 GB");
        add(2, "Apple Zone BD", "Chattogram", "MacBook Air M1", ProductCategory.LAPTOPS, "Apple", 72000, 110000L, ConditionGrade.EXCELLENT, true, 6, 3,
                "Professionally refurbished with a new battery. Silent, light and fast for study and office work.", null,
                "Chip", "Apple M1", "RAM", "8 GB", "Storage", "256 GB SSD");
        add(1, "TechBD Shop", "Dhaka", "iPhone 13 (128GB)", ProductCategory.SMARTPHONES, "Apple", 52000, 85000L, ConditionGrade.GOOD, false, 3, 7,
                "Factory unlocked with 88% battery health. Face ID, cameras and speakers are fully tested.", "Very light scratches on the frame.",
                "Storage", "128 GB", "Battery health", "88%");
        LoggerFactory.getLogger(DemoDataSeeder.class).info("Added demo shops and products");
    }

    private void add(int image, String shop, String district, String name, ProductCategory category, String brand, long price,
                     Long originalPrice, ConditionGrade condition, boolean refurbished, int warranty, int stock,
                     String description, String notes, String... specs) {
        Product p = new Product();
        p.setTenant(shops.computeIfAbsent(shop, s -> createShop(s, district)));
        p.setName(name);
        p.setCategory(category);
        p.setBrand(brand);
        p.setDescription(description);
        p.setPrice(price);
        p.setOriginalPrice(originalPrice);
        p.setCondition(condition);
        p.setConditionNotes(notes);
        p.setRefurbished(refurbished);
        p.setWarrantyMonths(warranty);
        p.setStock(stock);
        p.setDistrict(district);
        List<Spec> list = new ArrayList<>();
        for (int i = 0; i < specs.length; i += 2) list.add(new Spec(specs[i], specs[i + 1]));
        p.setSpecs(list);
        p.setStatus(ProductStatus.PUBLISHED);
        p.getImages().add(new ProductImage(p, "/images/products/" + image + ".jpg", null, 0));
        products.save(p);
    }

    private Tenant createShop(String name, String district) {
        Tenant tenant = tenants.save(new Tenant(name, TenantType.SHOP));
        User owner = new User();
        owner.setFullName(name + " (demo)");
        owner.setEmail("demo-" + name.toLowerCase().replaceAll("[^a-z]+", "-") + "@example.com");
        owner.setRole(Role.SELLER);
        owner.setStatus(UserStatus.ACTIVE);
        owner.setTenantId(tenant.getId());
        owner.setBusinessName(name);
        owner.setDistrict(district);
        users.save(owner);
        return tenant;
    }
}
