package com.atomdrops.repair;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class RepairApiTests {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 0, 0, 0};

    @Autowired MockMvc mvc;
    @Autowired TenantRepository tenants;
    @Autowired UserRepository users;
    @Autowired EntityManager em;

    User shopA;
    User shopB;
    User customer;
    User stranger;

    @BeforeEach
    void setUp() {
        shopA = user(Role.REPAIRER, "Fix A");
        shopB = user(Role.REPAIRER, "Fix B");
        customer = user(Role.CUSTOMER, null);
        stranger = user(Role.CUSTOMER, null);
    }

    @Test
    void fullRepairFromRequestToCompletion() throws Exception {
        long id = create(null);
        quote(shopA, id, 1500).andExpect(status().isOk()).andExpect(jsonPath("$.quotes", hasSize(1)));
        quote(shopB, id, 1200).andExpect(status().isOk()).andExpect(jsonPath("$.quotes", hasSize(1)));
        quote(shopA, id, 1000).andExpect(jsonPath("$.quotes[0].price").value(1000));

        mine(customer).andExpect(jsonPath("$[0].quotes", hasSize(2))).andExpect(jsonPath("$[0].quotes[0].shopName").value("Fix A"))
                .andExpect(jsonPath("$[0].contact").value(nullValue()));
        long quoteId = quoteOf("Fix A");
        accept(stranger, id, quoteId, 1000).andExpect(status().isNotFound());
        accept(customer, id, quoteId, 1500).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("QUOTE_CHANGED"));
        accept(customer, id, quoteId, 1000).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACCEPTED"))
                .andExpect(jsonPath("$.contact.phone").value("01711111111"));
        accept(customer, id, quoteId, 1000).andExpect(status().isConflict());
        quote(shopB, id, 900).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("REPAIR_CLOSED"));

        move(shopB, id, "IN_REPAIR", null).andExpect(status().isNotFound());
        move(shopA, id, "COMPLETED", null).andExpect(status().isConflict());
        move(shopA, id, "IN_REPAIR", null).andExpect(status().isOk());
        send(post("/api/customer/repairs/" + id + "/cancel"), customer, "").andExpect(status().isConflict());
        move(shopA, id, "READY", " ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("NOTE_REQUIRED"));
        move(shopA, id, "READY", "Screen replaced").andExpect(status().isOk());
        move(shopA, id, "COMPLETED", null).andExpect(status().isOk());
        mine(customer).andExpect(jsonPath("$[0].events[*].status", contains("OPEN", "ACCEPTED", "IN_REPAIR", "READY", "COMPLETED")))
                .andExpect(jsonPath("$[0].events[3].note").value("Screen replaced")).andExpect(jsonPath("$[0].price").value(1000));
        mvc.perform(get("/api/repair-shops")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + shopA.getTenantId() + ")].completed", contains(1)))
                .andExpect(jsonPath("$[?(@.id == " + shopB.getTenantId() + ")].completed", contains(0)));
    }

    @Test
    void contactStaysHiddenUntilAcceptedAndAskedShopOnly() throws Exception {
        long id = create(shopA.getTenantId());
        String mine = "$[?(@.id == " + id + ")]";
        open(shopB).andExpect(jsonPath(mine, hasSize(0)));
        quote(shopB, id, 500).andExpect(status().isConflict());
        String json = open(shopA).andExpect(jsonPath(mine, hasSize(1))).andReturn().getResponse().getContentAsString();
        org.assertj.core.api.Assertions.assertThat(json).doesNotContain("01812345678");

        quote(shopA, id, 500);
        accept(customer, id, quoteOf("Fix A"), 500).andExpect(status().isOk());
        jobs(shopA).andExpect(jsonPath("$[0].contact.phone").value("01812345678"));
        jobs(shopB).andExpect(jsonPath("$", hasSize(0)));
        open(shopA).andExpect(jsonPath(mine, hasSize(0)));
        mine(stranger).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void suspendedShopsDisappear() throws Exception {
        long id = create(null);
        quote(shopA, id, 500);
        long quoteId = quoteOf("Fix A");
        users.findById(shopA.getId()).orElseThrow().setStatus(UserStatus.SUSPENDED);
        flush();
        mine(customer).andExpect(jsonPath("$[0].quotes", hasSize(0)));
        accept(customer, id, quoteId, 500).andExpect(status().isNotFound());
        mvc.perform(get("/api/repair-shops")).andExpect(jsonPath("$[?(@.id == " + shopA.getTenantId() + ")]", hasSize(0)));
        send(post("/api/customer/repairs"), customer, body(shopA.getTenantId())).andExpect(status().isNotFound());
    }

    @Test
    void photosAndCancelling() throws Exception {
        long id = create(null);
        for (int i = 0; i < 3; i++) photo(customer, id, PNG).andExpect(status().isOk());
        photo(customer, id, PNG).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("TOO_MANY_REPAIR_IMAGES"));
        photo(stranger, id, PNG).andExpect(status().isNotFound());
        send(post("/api/customer/repairs/" + id + "/cancel"), stranger, "").andExpect(status().isNotFound());
        send(post("/api/customer/repairs/" + id + "/cancel"), customer, "").andExpect(jsonPath("$.status").value("CANCELLED"));
        photo(customer, id, PNG).andExpect(status().isConflict());
        quote(shopA, id, 500).andExpect(status().isConflict());
    }

    @Test
    void rolesAndInputAreChecked() throws Exception {
        mvc.perform(get("/api/customer/repairs")).andExpect(status().isUnauthorized());
        mine(shopA).andExpect(status().isForbidden());
        open(customer).andExpect(status().isForbidden());
        send(post("/api/customer/repairs"), customer, "{\"category\":\"OTHER\",\"device\":\"\",\"problem\":\"\",\"district\":\"Dhaka\",\"phone\":\"12\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.device").exists()).andExpect(jsonPath("$.errors.phone").exists());
        long id = create(null);
        quote(shopA, id, 0).andExpect(status().isBadRequest());
    }

    // --- helpers ---

    private long create(Long shopId) throws Exception {
        String json = send(post("/api/customer/repairs"), customer, body(shopId)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.id")).longValue();
    }

    private static String body(Long shopId) {
        return """
                {"shopId":%s,"category":"SMARTPHONES","device":"iPhone 11","problem":"Broken screen","district":"Dhaka","phone":"01812345678"}"""
                .formatted(shopId);
    }

    private long quoteOf(String shop) throws Exception {
        String json = mine(customer).andReturn().getResponse().getContentAsString();
        java.util.List<Number> ids = JsonPath.read(json, "$[0].quotes[?(@.shopName == '" + shop + "')].id");
        return ids.getFirst().longValue();
    }

    private ResultActions mine(User u) throws Exception {
        return send(get("/api/customer/repairs"), u, "");
    }

    private ResultActions open(User u) throws Exception {
        return send(get("/api/repairer/repairs/open"), u, "");
    }

    private ResultActions jobs(User u) throws Exception {
        return send(get("/api/repairer/repairs"), u, "");
    }

    private ResultActions quote(User u, long id, long price) throws Exception {
        return send(put("/api/repairer/repairs/" + id + "/quote"), u, "{\"price\":%d,\"days\":3,\"message\":\"\"}".formatted(price));
    }

    private ResultActions accept(User u, long id, long quoteId, long price) throws Exception {
        return send(post("/api/customer/repairs/" + id + "/accept"), u, "{\"quoteId\":%d,\"expectedPrice\":%d}".formatted(quoteId, price));
    }

    private ResultActions move(User u, long id, String status, String note) throws Exception {
        return send(patch("/api/repairer/repairs/" + id + "/status"), u,
                "{\"status\":\"" + status + "\"" + (note == null ? "" : ",\"note\":\"" + note + "\"") + "}");
    }

    private ResultActions photo(User u, long id, byte[] data) throws Exception {
        flush();
        ResultActions r = mvc.perform(multipart("/api/customer/repairs/" + id + "/images")
                .file(new MockMultipartFile("file", "x.png", "image/png", data)).with(as(u)));
        flush();
        return r;
    }

    private ResultActions send(MockHttpServletRequestBuilder req, User u, String body) throws Exception {
        ResultActions r = mvc.perform(req.with(as(u)).contentType(MediaType.APPLICATION_JSON).content(body));
        flush();
        return r;
    }

    private User user(Role role, String shop) {
        User u = new User();
        u.setFullName("Test");
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setPhone("01711111111");
        u.setRole(role);
        u.setStatus(UserStatus.ACTIVE);
        if (shop != null) {
            u.setTenantId(tenants.save(new Tenant(shop, TenantType.REPAIR_CENTER)).getId());
            u.setBusinessName(shop);
        }
        return users.save(u);
    }

    private static RequestPostProcessor as(User u) {
        return jwt().jwt(j -> {
            j.subject(u.getId().toString());
            if (u.getTenantId() != null) j.claim("tenant_id", u.getTenantId());
        }).authorities(new SimpleGrantedAuthority("ROLE_" + u.getRole()));
    }

    private void flush() {
        em.flush();
        em.clear();
    }
}
