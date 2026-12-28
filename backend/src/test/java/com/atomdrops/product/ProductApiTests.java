package com.atomdrops.product;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.atomdrops.user.*;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ProductApiTests {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 0, 0, 0};

    @Autowired MockMvc mvc;
    @Autowired TenantRepository tenants;
    @Autowired UserRepository users;
    @Autowired ProductRepository products;
    @Autowired EntityManager em;

    User seller;
    User other;

    @BeforeEach
    void setUp() {
        seller = seller("Shop A");
        other = seller("Shop B");
    }

    @Test
    void draftIsHiddenUntilPublishedAndPublishingNeedsAPhoto() throws Exception {
        long id = create(seller, "Pixel 8", 40000, 5);
        mvc.perform(get("/api/products/" + id)).andExpect(status().isNotFound());
        publish(seller, id).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("IMAGE_REQUIRED"));

        addPhoto(seller, id).andExpect(status().isOk()).andExpect(jsonPath("$.images", hasSize(1)));
        publish(seller, id).andExpect(status().isOk());
        flush();
        mvc.perform(get("/api/products/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.shop.name").value("Shop A"))
                .andExpect(jsonPath("$.specs[0].label").value("RAM"))
                .andExpect(jsonPath("$.specs[1].label").value("Colour"));
    }

    @Test
    void sellersCannotSeeOrChangeAnotherShopsProducts() throws Exception {
        long id = create(seller, "Pixel 8", 40000, 5);
        mvc.perform(get("/api/seller/products/" + id).with(as(other))).andExpect(status().isNotFound());
        mvc.perform(delete("/api/seller/products/" + id).with(as(other))).andExpect(status().isNotFound());
        mvc.perform(put("/api/seller/products/" + id).with(as(other)).contentType(MediaType.APPLICATION_JSON)
                .content(body("Hacked", 1, 1))).andExpect(status().isNotFound());
        addPhoto(other, id).andExpect(status().isNotFound());
        mvc.perform(get("/api/seller/products").with(as(other))).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void onlySellersReachTheSellerApi() throws Exception {
        mvc.perform(get("/api/seller/products")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/seller/products").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER"))))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/seller/products").with(jwt().authorities(new SimpleGrantedAuthority("STATUS_PENDING"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void suspendingASellerHidesTheirProducts() throws Exception {
        long id = published(seller, "Pixel 8", 40000, 5);
        mvc.perform(get("/api/products/" + id)).andExpect(status().isOk());
        users.findById(seller.getId()).orElseThrow().setStatus(UserStatus.SUSPENDED);
        flush();
        mvc.perform(get("/api/products/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void searchFiltersSortsAndSkipsSoldOut() throws Exception {
        String tag = UUID.randomUUID().toString().substring(0, 8);
        published(seller, tag + " cheap", 1000, 1);
        published(other, tag + " 50% dear", 9000, 1);
        published(seller, tag + " soldout", 500, 0);

        mvc.perform(get("/api/products").param("q", tag.toUpperCase()).param("sort", "price_asc"))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items[0].price").value(1000));
        mvc.perform(get("/api/products").param("q", tag).param("minPrice", "5000")).andExpect(jsonPath("$.total").value(1));
        mvc.perform(get("/api/products").param("q", tag).param("category", "LAPTOPS")).andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/products").param("q", tag + " 50%")).andExpect(jsonPath("$.total").value(1));
        mvc.perform(get("/api/products").param("q", tag + "%cheap")).andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/products").param("category", "NOPE")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/products/categories")).andExpect(jsonPath("$.SMARTPHONES", greaterThanOrEqualTo(2)));
    }

    @Test
    void rejectsBadInputAndFakeImages() throws Exception {
        mvc.perform(post("/api/seller/products").with(as(seller)).contentType(MediaType.APPLICATION_JSON)
                .content(body("X", 0, 1))).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.price").exists());
        long id = create(seller, "Pixel 8", 40000, 5);
        mvc.perform(multipart("/api/seller/products/" + id + "/images")
                        .file(new MockMultipartFile("file", "x.png", "image/png", "<script>alert(1)</script>".getBytes())).with(as(seller)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("IMAGE_TYPE"));
    }

    @Test
    void coverAndImageLimitAndDashboard() throws Exception {
        long id = create(seller, "Pixel 8", 40000, 2);
        for (int i = 0; i < 6; i++) addPhoto(seller, id).andExpect(status().isOk());
        addPhoto(seller, id).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("TOO_MANY_IMAGES"));
        flush();
        Long last = products.findById(id).orElseThrow().getImages().getLast().getId();
        mvc.perform(post("/api/seller/products/" + id + "/images/" + last + "/cover").with(as(seller))).andExpect(status().isOk());
        flush();
        mvc.perform(get("/api/seller/products/" + id).with(as(seller)))
                .andExpect(jsonPath("$.images", hasSize(6))).andExpect(jsonPath("$.images[0].id").value(last));
        mvc.perform(get("/api/seller/dashboard").with(as(seller)))
                .andExpect(jsonPath("$.drafts").value(1)).andExpect(jsonPath("$.units").value(2))
                .andExpect(jsonPath("$.inventoryValue").value(80000)).andExpect(jsonPath("$.lowStock").value(1));
        mvc.perform(delete("/api/seller/products/" + id).with(as(seller))).andExpect(status().isNoContent());
    }

    // --- helpers ---

    private User seller(String shop) {
        Tenant t = tenants.save(new Tenant(shop, TenantType.SHOP));
        User u = new User();
        u.setFullName(shop);
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setRole(Role.SELLER);
        u.setStatus(UserStatus.ACTIVE);
        u.setTenantId(t.getId());
        return users.save(u);
    }

    private RequestPostProcessor as(User u) {
        return jwt().jwt(j -> j.subject(u.getId().toString()).claim("tenant_id", u.getTenantId()))
                .authorities(new SimpleGrantedAuthority("ROLE_SELLER"));
    }

    private static String body(String name, long price, int stock) {
        return """
                {"name":"%s","category":"SMARTPHONES","description":"Nice","price":%d,"condition":"GOOD","stock":%d,
                 "district":"Dhaka","specs":[{"label":"RAM","value":"8 GB"},{"label":"Colour","value":"Black"}]}"""
                .formatted(name, price, stock);
    }

    private long create(User u, String name, long price, int stock) throws Exception {
        String json = mvc.perform(post("/api/seller/products").with(as(u)).contentType(MediaType.APPLICATION_JSON)
                .content(body(name, price, stock))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) com.jayway.jsonpath.JsonPath.read(json, "$.id")).longValue();
    }

    private long published(User u, String name, long price, int stock) throws Exception {
        long id = create(u, name, price, stock);
        addPhoto(u, id);
        publish(u, id).andExpect(status().isOk());
        flush();
        return id;
    }

    private org.springframework.test.web.servlet.ResultActions addPhoto(User u, long id) throws Exception {
        return mvc.perform(multipart("/api/seller/products/" + id + "/images")
                .file(new MockMultipartFile("file", "x.png", "image/png", PNG)).with(as(u)));
    }

    private org.springframework.test.web.servlet.ResultActions publish(User u, long id) throws Exception {
        return mvc.perform(patch("/api/seller/products/" + id + "/status").with(as(u))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PUBLISHED\"}"));
    }

    private void flush() {
        em.flush();
        em.clear();
    }
}
