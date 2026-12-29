package com.atomdrops.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.atomdrops.product.*;
import com.atomdrops.user.*;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AdminContentTests {

    @Autowired MockMvc mvc;
    @Autowired TenantRepository tenants;
    @Autowired UserRepository users;
    @Autowired ProductRepository products;
    @Autowired JdbcTemplate db;
    @Autowired EntityManager em;

    final String tag = UUID.randomUUID().toString().substring(0, 8);
    User admin;
    User seller;
    User repairer;
    User customer;
    long product;
    long order;
    long repair;

    @BeforeEach
    void setUp() throws Exception {
        admin = user(Role.ADMIN, null);
        seller = user(Role.SELLER, "Shop " + tag);
        repairer = user(Role.REPAIRER, "Fix " + tag);
        customer = user(Role.CUSTOMER, null);
        Product p = new Product();
        p.setTenant(tenants.findById(seller.getTenantId()).orElseThrow());
        p.setName("Phone " + tag);
        p.setCategory(ProductCategory.OTHER);
        p.setDescription("Nice");
        p.setPrice(1000);
        p.setCondition(ConditionGrade.GOOD);
        p.setStock(5);
        p.setDistrict("Dhaka");
        p.setStatus(ProductStatus.PUBLISHED);
        product = products.save(p).getId();
        send(post("/api/customer/cart/items"), customer, "{\"productId\":" + product + ",\"quantity\":2}").andExpect(status().isOk());
        order = id(send(post("/api/customer/orders"), customer,
                "{\"recipientName\":\"T\",\"phone\":\"01712345678\",\"address\":\"R\",\"district\":\"Dhaka\",\"expectedTotal\":2000}"), "$.orders[0].id");
        repair = id(send(post("/api/customer/repairs"), customer,
                "{\"category\":\"OTHER\",\"device\":\"Fan " + tag + "\",\"problem\":\"Noise\",\"district\":\"Dhaka\",\"phone\":\"01712345678\"}"), "$.id");
        send(put("/api/repairer/repairs/" + repair + "/quote"), repairer, "{\"price\":500,\"days\":1}").andExpect(status().isOk());
    }

    @Test
    void hidingAndShowingAgain() throws Exception {
        hide("PRODUCTS", product, true);
        hide("ORDERS", order, true);
        hide("REPAIRS", repair, true);
        send(get("/api/products/" + product), customer, "").andExpect(status().isNotFound());
        send(get("/api/seller/products"), seller, "").andExpect(jsonPath("$[0].hidden").value(true));
        send(post("/api/customer/cart/items"), customer, "{\"productId\":" + product + ",\"quantity\":1}").andExpect(status().isNotFound());
        send(get("/api/customer/orders"), customer, "").andExpect(jsonPath("$", hasSize(0)));
        send(get("/api/seller/orders"), seller, "").andExpect(jsonPath("$", hasSize(0)));
        send(post("/api/customer/orders/" + order + "/cancel"), customer, "").andExpect(status().isNotFound());
        send(get("/api/customer/repairs"), customer, "").andExpect(jsonPath("$", hasSize(0)));
        send(get("/api/repairer/repairs/open"), repairer, "").andExpect(jsonPath("$[?(@.id == " + repair + ")]", hasSize(0)));
        send(put("/api/repairer/repairs/" + repair + "/quote"), repairer, "{\"price\":400,\"days\":1}").andExpect(status().isConflict());

        for (String type : new String[] {"PRODUCTS", "ORDERS", "REPAIRS"}) {
            list(type, true).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].hidden").value(true));
            list(type, false).andExpect(jsonPath("$.total").value(0));
        }
        hide("PRODUCTS", product, false);
        hide("ORDERS", order, false);
        hide("REPAIRS", repair, false);
        send(get("/api/products/" + product), customer, "").andExpect(status().isOk());
        send(get("/api/customer/orders"), customer, "").andExpect(jsonPath("$", hasSize(1)));
        send(get("/api/customer/repairs"), customer, "").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void removingAnOrderReturnsUnsentStockAndAProductLeavesTheOrder() throws Exception {
        assertThat(stock()).isEqualTo(3);
        remove("content/ORDERS/" + order).andExpect(status().isNoContent());
        assertThat(stock()).isEqualTo(5);
        remove("content/ORDERS/" + order).andExpect(status().isNotFound());
        remove("content/REPAIRS/" + repair).andExpect(status().isNoContent());
        remove("content/PRODUCTS/" + product).andExpect(status().isNoContent());
        send(get("/api/seller/products"), seller, "").andExpect(jsonPath("$", hasSize(0)));
        list("REPAIRS", null).andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void sentOrdersDoNotReturnStock() throws Exception {
        db.update("update orders set status = 'SHIPPED' where id = ?", order);
        remove("content/ORDERS/" + order).andExpect(status().isNoContent());
        assertThat(stock()).isEqualTo(3);
    }

    @Test
    void removingACustomerKeepsTheShop() throws Exception {
        remove("users/" + customer.getId()).andExpect(status().isNoContent());
        assertThat(stock()).isEqualTo(5);
        assertThat(count("orders where customer_id", customer.getId())).isZero();
        assertThat(count("repair_requests where customer_id", customer.getId())).isZero();
        assertThat(count("users where id", customer.getId())).isZero();
    }

    @Test
    void removingShopsRemovesWhatBelongsToThem() throws Exception {
        remove("users/" + repairer.getId()).andExpect(status().isNoContent());
        assertThat(count("repair_quotes where request_id", repair)).isZero();
        assertThat(count("repair_requests where id", repair)).isEqualTo(1);
        remove("users/" + seller.getId()).andExpect(status().isNoContent());
        assertThat(count("products where id", product)).isZero();
        assertThat(count("tenants where id", seller.getTenantId())).isZero();
        assertThat(count("users where id", customer.getId())).isEqualTo(1);
    }

    @Test
    void onlyAdminsAndNeverAdmins() throws Exception {
        send(get("/api/admin/content/PRODUCTS"), seller, "").andExpect(status().isForbidden());
        send(delete("/api/admin/content/PRODUCTS/" + product), seller, "").andExpect(status().isForbidden());
        send(delete("/api/admin/users/" + customer.getId()), customer, "").andExpect(status().isForbidden());
        remove("users/" + admin.getId()).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ADMIN_PROTECTED"));
        send(get("/api/admin/content/NOPE"), admin, "").andExpect(status().isBadRequest());
    }

    // --- helpers ---

    private void hide(String type, long id, boolean hidden) throws Exception {
        send(patch("/api/admin/content/" + type + "/" + id + "/hidden"), admin, "{\"hidden\":" + hidden + "}").andExpect(status().isNoContent());
    }

    private ResultActions remove(String path) throws Exception {
        return send(delete("/api/admin/" + path), admin, "");
    }

    private ResultActions list(String type, Boolean hidden) throws Exception {
        MockHttpServletRequestBuilder req = get("/api/admin/content/" + type).param("q", tag.toUpperCase());
        return send(hidden == null ? req : req.param("hidden", hidden.toString()), admin, "").andExpect(status().isOk());
    }

    private int stock() {
        return db.queryForObject("select stock from products where id = ?", Integer.class, product);
    }

    private long count(String tableAndColumn, long id) {
        return db.queryForObject("select count(*) from " + tableAndColumn + " = ?", Long.class, id);
    }

    private static long id(ResultActions r, String path) throws Exception {
        return ((Number) JsonPath.read(r.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), path)).longValue();
    }

    private ResultActions send(MockHttpServletRequestBuilder req, User u, String body) throws Exception {
        em.flush();
        em.clear();
        ResultActions r = mvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(body).with(jwt().jwt(j -> {
            j.subject(u.getId().toString());
            if (u.getTenantId() != null) j.claim("tenant_id", u.getTenantId());
        }).authorities(new SimpleGrantedAuthority("ROLE_" + u.getRole()))));
        em.flush();
        em.clear();
        return r;
    }

    private User user(Role role, String shop) {
        User u = new User();
        u.setFullName("Test");
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setRole(role);
        u.setStatus(UserStatus.ACTIVE);
        if (shop != null) {
            u.setTenantId(tenants.save(new Tenant(shop, role == Role.SELLER ? TenantType.SHOP : TenantType.REPAIR_CENTER)).getId());
            u.setBusinessName(shop);
        }
        return users.save(u);
    }
}
