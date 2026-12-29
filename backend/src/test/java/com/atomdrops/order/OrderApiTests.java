package com.atomdrops.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.atomdrops.product.*;
import com.atomdrops.user.*;
import com.jayway.jsonpath.JsonPath;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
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
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** Not @Transactional: these tests need real commits, because they check rollbacks and simultaneous requests. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrderApiTests {

    @Autowired MockMvc mvc;
    @Autowired TenantRepository tenants;
    @Autowired UserRepository users;
    @Autowired ProductRepository products;
    @Autowired JdbcTemplate db;

    User sellerA;
    User sellerB;
    User customer;
    User stranger;
    long phone;
    long laptop;

    @BeforeEach
    void setUp() {
        sellerA = user(Role.SELLER, "Shop A");
        sellerB = user(Role.SELLER, "Shop B");
        customer = user(Role.CUSTOMER, null);
        stranger = user(Role.CUSTOMER, null);
        phone = product(sellerA, "Phone", 1000, 5);
        laptop = product(sellerB, "Laptop", 3000, 1);
    }

    @AfterEach
    void cleanUp() {
        List.of("orders", "products").forEach(t -> db.update("delete from " + t + " where tenant_id in (?, ?)", sellerA.getTenantId(), sellerB.getTenantId()));
        List.of(sellerA, sellerB, customer, stranger).forEach(u -> db.update("delete from users where id = ?", u.getId()));
        List.of(sellerA, sellerB).forEach(u -> db.update("delete from tenants where id = ?", u.getTenantId()));
    }

    @Test
    void cartAddsUpAndRespectsStockAndLimit() throws Exception {
        add(customer, phone, 2).andExpect(status().isOk());
        add(customer, phone, 1).andExpect(jsonPath("$.items", hasSize(1))).andExpect(jsonPath("$.count").value(3)).andExpect(jsonPath("$.total").value(3000));
        add(customer, phone, 3).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("NOT_ENOUGH_STOCK"));
        setStock(phone, 50);
        add(customer, phone, 8).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CART_LIMIT"));
        send(put("/api/customer/cart/items/" + phone), customer, "{\"quantity\":1}").andExpect(jsonPath("$.total").value(1000));
        send(put("/api/customer/cart/items/" + phone), customer, "{\"quantity\":0}").andExpect(status().isBadRequest());
        mvc.perform(get("/api/customer/cart").with(as(stranger))).andExpect(jsonPath("$.items", hasSize(0)));
        mvc.perform(delete("/api/customer/cart/items/" + phone).with(as(customer))).andExpect(jsonPath("$.count").value(0));
    }

    @Test
    void checkoutMakesOneOrderPerShopTakesStockAndEmptiesTheCart() throws Exception {
        add(customer, phone, 2);
        add(customer, laptop, 1);
        String json = checkout(customer, 5000).andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(5000)).andExpect(jsonPath("$.orders", hasSize(2)))
                .andExpect(jsonPath("$.orders[*].paymentStatus", everyItem(is("PROCESSING"))))
                .andReturn().getResponse().getContentAsString();
        assertThat(stock(phone)).isEqualTo(3);
        assertThat(stock(laptop)).isZero();
        mvc.perform(get("/api/customer/cart").with(as(customer))).andExpect(jsonPath("$.count").value(0));
        checkout(customer, 0).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CART_EMPTY"));

        String checkoutId = JsonPath.read(json, "$.checkoutId");
        mvc.perform(get("/api/customer/checkouts/" + checkoutId).with(as(customer))).andExpect(jsonPath("$.total").value(5000));
        mvc.perform(get("/api/customer/checkouts/" + checkoutId).with(as(stranger))).andExpect(status().isNotFound());
        mvc.perform(get("/api/customer/orders").with(as(stranger))).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/seller/orders").with(as(sellerA))).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].items[0].name").value("Phone")).andExpect(jsonPath("$[0].total").value(2000));
    }

    @Test
    void aFailedCheckoutChangesNothing() throws Exception {
        add(customer, phone, 2);
        add(customer, laptop, 1);
        db.update("update products set price = 3500 where id = ?", laptop);
        checkout(customer, 5000).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PRICE_CHANGED"));
        setStock(laptop, 0);
        checkout(customer, 5500).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CART_CHANGED"));
        setStock(laptop, 1);
        db.update("update users set status = 'SUSPENDED' where id = ?", sellerB.getId());
        checkout(customer, 5500).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CART_CHANGED"));
        mvc.perform(get("/api/customer/cart").with(as(customer))).andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[1].maxQuantity").value(0));
        assertThat(stock(phone)).isEqualTo(5);
        assertThat(stock(laptop)).isEqualTo(1);
        mvc.perform(get("/api/customer/orders").with(as(customer))).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void sellerMovesAnOrderStepByStepAndOnlyTheirOwn() throws Exception {
        long id = order(phone, 2, 2000);
        move(sellerB, id, "CONFIRMED").andExpect(status().isNotFound());
        move(sellerA, id, "DELIVERED").andExpect(status().isConflict());
        move(sellerA, id, "CONFIRMED").andExpect(jsonPath("$.status").value("CONFIRMED"));
        cancel(customer, id).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ORDER_STATUS"));
        move(sellerA, id, "SHIPPED").andExpect(status().isOk());
        move(sellerA, id, "CANCELLED").andExpect(status().isConflict());
        move(sellerA, id, "DELIVERED").andExpect(status().isOk());
        assertThat(stock(phone)).isEqualTo(3);
    }

    @Test
    void cancellingReturnsTheStockOnce() throws Exception {
        long id = order(phone, 2, 2000);
        assertThat(stock(phone)).isEqualTo(3);
        cancel(stranger, id).andExpect(status().isNotFound());
        cancel(customer, id).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        cancel(customer, id).andExpect(status().isConflict());
        move(sellerA, id, "CANCELLED").andExpect(status().isConflict());
        assertThat(stock(phone)).isEqualTo(5);
    }

    @Test
    void anOrderSurvivesDeletingItsProduct() throws Exception {
        long id = order(phone, 1, 1000);
        mvc.perform(delete("/api/seller/products/" + phone).with(as(sellerA))).andExpect(status().isNoContent());
        mvc.perform(get("/api/customer/orders").with(as(customer))).andExpect(jsonPath("$[0].items[0].name").value("Phone"))
                .andExpect(jsonPath("$[0].items[0].productId").value(nullValue()));
        cancel(customer, id).andExpect(status().isOk());
    }

    @Test
    void onlyCustomersOrderAndTheAddressIsChecked() throws Exception {
        mvc.perform(get("/api/customer/cart")).andExpect(status().isUnauthorized());
        add(sellerA, phone, 1).andExpect(status().isForbidden());
        mvc.perform(get("/api/seller/orders").with(as(customer))).andExpect(status().isForbidden());
        add(customer, phone, 1);
        send(post("/api/customer/orders"), customer, "{\"recipientName\":\" \",\"phone\":\"123\",\"address\":\"\",\"district\":\"\",\"expectedTotal\":1000}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.phone").exists()).andExpect(jsonPath("$.errors.address").exists());
    }

    @Test
    void theLastItemIsSoldOnceAndADoubleClickOrdersOnce() throws Exception {
        add(customer, laptop, 1);
        add(stranger, laptop, 1);
        assertThat(together(() -> checkoutStatus(customer, 3000), () -> checkoutStatus(stranger, 3000))).containsExactlyInAnyOrder(201, 409);
        assertThat(stock(laptop)).isZero();

        db.update("delete from cart_items where user_id = ?", customer.getId());
        add(customer, phone, 2);
        assertThat(together(() -> checkoutStatus(customer, 2000), () -> checkoutStatus(customer, 2000))).containsExactlyInAnyOrder(201, 409);
        assertThat(stock(phone)).isEqualTo(3);
    }

    // --- helpers ---

    private List<Integer> together(Callable<Integer> a, Callable<Integer> b) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<Integer> first = pool.submit(() -> { start.await(); return a.call(); });
            Future<Integer> second = pool.submit(() -> { start.await(); return b.call(); });
            return List.of(first.get(), second.get());
        }
    }

    private int checkoutStatus(User u, long total) throws Exception {
        return checkout(u, total).andReturn().getResponse().getStatus();
    }

    private long order(long productId, int quantity, long total) throws Exception {
        add(customer, productId, quantity);
        String json = checkout(customer, total).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.orders[0].id")).longValue();
    }

    private ResultActions add(User u, long productId, int quantity) throws Exception {
        return send(post("/api/customer/cart/items"), u, "{\"productId\":%d,\"quantity\":%d}".formatted(productId, quantity));
    }

    private ResultActions checkout(User u, long total) throws Exception {
        return send(post("/api/customer/orders"), u, """
                {"recipientName":"Test","phone":"01712345678","address":"Road 1","district":"Dhaka","expectedTotal":%d}""".formatted(total));
    }

    private ResultActions cancel(User u, long id) throws Exception {
        return mvc.perform(post("/api/customer/orders/" + id + "/cancel").with(as(u)));
    }

    private ResultActions move(User u, long id, String status) throws Exception {
        return send(patch("/api/seller/orders/" + id + "/status"), u, "{\"status\":\"" + status + "\"}");
    }

    private ResultActions send(MockHttpServletRequestBuilder req, User u, String body) throws Exception {
        return mvc.perform(req.with(as(u)).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private int stock(long id) {
        return db.queryForObject("select stock from products where id = ?", Integer.class, id);
    }

    private void setStock(long id, int stock) {
        db.update("update products set stock = ? where id = ?", stock, id);
    }

    private User user(Role role, String shop) {
        User u = new User();
        u.setFullName("Test");
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setRole(role);
        u.setStatus(UserStatus.ACTIVE);
        if (shop != null) u.setTenantId(tenants.save(new Tenant(shop, TenantType.SHOP)).getId());
        return users.save(u);
    }

    private long product(User seller, String name, long price, int stock) {
        Product p = new Product();
        p.setTenant(tenants.findById(seller.getTenantId()).orElseThrow());
        p.setName(name);
        p.setCategory(ProductCategory.OTHER);
        p.setDescription("Nice");
        p.setPrice(price);
        p.setCondition(ConditionGrade.GOOD);
        p.setStock(stock);
        p.setDistrict("Dhaka");
        p.setStatus(ProductStatus.PUBLISHED);
        return products.save(p).getId();
    }

    private static RequestPostProcessor as(User u) {
        return jwt().jwt(j -> {
            j.subject(u.getId().toString());
            if (u.getTenantId() != null) j.claim("tenant_id", u.getTenantId());
        }).authorities(new SimpleGrantedAuthority("ROLE_" + u.getRole()));
    }
}
