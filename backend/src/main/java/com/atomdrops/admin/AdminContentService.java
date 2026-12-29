package com.atomdrops.admin;

import com.atomdrops.admin.AdminDtos.ContentRow;
import com.atomdrops.common.ApiException;
import com.atomdrops.product.ProductDtos.PageResponse;
import com.atomdrops.storage.ImageStorage;
import com.atomdrops.user.Role;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Lets an admin see, hide and permanently remove everything on the platform. */
@Service
@Transactional
public class AdminContentService {

    static final int PAGE_SIZE = 20;

    private final JdbcClient db;
    private final ImageStorage storage;

    public AdminContentService(JdbcClient db, ImageStorage storage) {
        this.db = db;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public PageResponse<ContentRow> list(ContentType type, String q, Boolean hidden, int page) {
        String from = " from (" + type.select + ") c where (:hidden::boolean is null or c.hidden = :hidden::boolean)"
                + " and position(lower(:q) in lower(concat_ws(' ', c.title, c.shop, c.customer, c.detail))) > 0";
        String needle = q == null ? "" : q.trim();
        long total = db.sql("select count(*)" + from).param("hidden", hidden).param("q", needle).query(Long.class).single();
        int current = Math.max(page, 0);
        List<ContentRow> rows = db.sql("select *" + from + " order by c.created_at desc, c.id desc limit :size offset :skip")
                .param("hidden", hidden).param("q", needle).param("size", PAGE_SIZE).param("skip", (long) current * PAGE_SIZE)
                .query((rs, n) -> new ContentRow(rs.getLong("id"), rs.getString("title"), rs.getString("shop"), rs.getString("customer"),
                        rs.getString("detail"), rs.getObject("amount", Long.class), rs.getString("status"), rs.getBoolean("hidden"),
                        rs.getTimestamp("created_at").toInstant())).list();
        return new PageResponse<>(rows, current, (int) Math.ceilDiv(total, PAGE_SIZE), total);
    }

    public void setHidden(ContentType type, Long id, boolean hidden) {
        int changed = db.sql("update " + type.table + " set hidden = :hidden where id = :id").param("hidden", hidden).param("id", id).update();
        if (changed == 0) throw notFound();
    }

    public void remove(ContentType type, Long id) {
        if (db.sql("select id from " + type.table + " where id = :id for update").param("id", id).query(Long.class).optional().isEmpty()) {
            throw notFound();
        }
        switch (type) {
            case PRODUCTS -> removeProducts("id = :id", id);
            case ORDERS -> removeOrders("id = :id", id);
            case REPAIRS -> removeRepairs("id = :id", id);
        }
    }

    /** Removes an account with everything that belongs to it, including its shop. */
    public void removeUser(Long id) {
        record Account(Role role, Long tenantId) {}
        Account account = db.sql("select role, tenant_id from users where id = :id for update").param("id", id)
                .query((rs, n) -> new Account(Role.valueOf(rs.getString("role")), rs.getObject("tenant_id", Long.class)))
                .optional().orElseThrow(AdminContentService::notFound);
        if (account.role() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ADMIN_PROTECTED", "Admin accounts cannot be changed here.");
        }
        removeOrders("customer_id = :id", id);
        removeRepairs("customer_id = :id", id);
        Long shop = account.tenantId();
        if (shop != null) {
            removeOrders("tenant_id = :id", shop);
            removeRepairs("(tenant_id = :id or requested_tenant_id = :id)", shop);
            db.sql("delete from repair_quotes where tenant_id = :id").param("id", shop).update();
            removeProducts("tenant_id = :id", shop);
        }
        db.sql("delete from users where id = :id").param("id", id).update();
        if (shop != null) db.sql("delete from tenants where id = :id").param("id", shop).update();
    }

    private void removeProducts(String where, Long id) {
        deleteImagesAfterCommit("select storage_key from product_images where storage_key is not null and product_id in (select id from products where " + where + ")", id);
        db.sql("delete from products where " + where).param("id", id).update();
    }

    /** Products of orders that were not sent yet go back into stock. */
    private void removeOrders(String where, Long id) {
        db.sql("select id from orders where " + where + " order by id for update").param("id", id).query(Long.class).list();
        db.sql("""
                update products p set stock = p.stock + back.quantity
                from (select i.product_id, sum(i.quantity) as quantity from order_items i
                      where i.order_id in (select id from orders where status in ('PENDING', 'CONFIRMED') and\s""" + where + """
                )
                      group by i.product_id) back
                where p.id = back.product_id""").param("id", id).update();
        db.sql("delete from orders where " + where).param("id", id).update();
    }

    private void removeRepairs(String where, Long id) {
        deleteImagesAfterCommit("select storage_key from repair_images where storage_key is not null and request_id in (select id from repair_requests where " + where + ")", id);
        db.sql("delete from repair_requests where " + where).param("id", id).update();
    }

    /** Photos cannot be rolled back, so they go only after the database change is final. */
    private void deleteImagesAfterCommit(String keysSql, Long id) {
        List<String> keys = new ArrayList<>(db.sql(keysSql).param("id", id).query(String.class).list());
        if (keys.isEmpty()) return;
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                keys.forEach(storage::delete);
            }
        });
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "It no longer exists.");
    }
}
