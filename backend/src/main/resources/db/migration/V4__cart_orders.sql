CREATE TABLE cart_items (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    product_id  BIGINT      NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    quantity    INTEGER     NOT NULL CHECK (quantity BETWEEN 1 AND 10),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, product_id)
);

-- One order per shop. A checkout with products of several shops creates several orders with the same checkout_id.
CREATE TABLE orders (
    id              BIGSERIAL PRIMARY KEY,
    checkout_id     UUID         NOT NULL,
    customer_id     BIGINT       NOT NULL REFERENCES users (id),
    tenant_id       BIGINT       NOT NULL REFERENCES tenants (id),
    status          VARCHAR(20)  NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    payment_status  VARCHAR(20)  NOT NULL CHECK (payment_status IN ('PROCESSING', 'PAID')),
    total           BIGINT       NOT NULL CHECK (total > 0),           -- whole taka
    recipient_name  VARCHAR(120) NOT NULL,
    phone           VARCHAR(20)  NOT NULL,
    address         VARCHAR(300) NOT NULL,
    district        VARCHAR(60)  NOT NULL,
    note            VARCHAR(300),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_customer ON orders (customer_id, created_at DESC);
CREATE INDEX idx_orders_tenant ON orders (tenant_id, created_at DESC);
CREATE INDEX idx_orders_checkout ON orders (checkout_id);

-- Name and price are copied, so an old order stays correct after the seller edits or deletes the product.
CREATE TABLE order_items (
    id            BIGSERIAL PRIMARY KEY,
    order_id      BIGINT       NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id    BIGINT       REFERENCES products (id) ON DELETE SET NULL,
    product_name  VARCHAR(150) NOT NULL,
    unit_price    BIGINT       NOT NULL CHECK (unit_price > 0),
    quantity      INTEGER      NOT NULL CHECK (quantity > 0)
);

CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_product ON order_items (product_id);
