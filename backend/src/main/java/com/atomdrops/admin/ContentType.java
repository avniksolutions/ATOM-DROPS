package com.atomdrops.admin;

/** What an admin can hide or remove. The SQL is fixed text, so nothing from a request ever becomes part of a query. */
public enum ContentType {
    PRODUCTS("products", """
            select p.id, p.name as title, t.name as shop, null as customer, p.description as detail, p.price as amount,
                   p.status, p.hidden, p.created_at
            from products p join tenants t on t.id = p.tenant_id"""),
    ORDERS("orders", """
            select o.id, 'AD-' || lpad(o.id::text, 6, '0') as title, t.name as shop, o.recipient_name || ' ' || o.phone as customer,
                   (select string_agg(i.product_name || ' × ' || i.quantity, ', ' order by i.id) from order_items i where i.order_id = o.id) as detail,
                   o.total as amount, o.status, o.hidden, o.created_at
            from orders o join tenants t on t.id = o.tenant_id"""),
    REPAIRS("repair_requests", """
            select r.id, 'RP-' || lpad(r.id::text, 6, '0') || ' ' || r.device as title, t.name as shop,
                   u.full_name || ' ' || r.phone as customer, r.problem as detail, r.price as amount, r.status, r.hidden, r.created_at
            from repair_requests r join users u on u.id = r.customer_id
                 left join tenants t on t.id = coalesce(r.tenant_id, r.requested_tenant_id)""");

    final String table;
    final String select;

    ContentType(String table, String select) {
        this.table = table;
        this.select = select;
    }
}
