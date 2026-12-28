-- Products belong to a tenant (the seller's shop). Every seller query filters on tenant_id.
CREATE TABLE products (
    id               BIGSERIAL PRIMARY KEY,
    tenant_id        BIGINT       NOT NULL REFERENCES tenants (id),
    name             VARCHAR(150) NOT NULL,
    category         VARCHAR(30)  NOT NULL,
    brand            VARCHAR(80),
    description      TEXT         NOT NULL,
    price            BIGINT       NOT NULL CHECK (price > 0),          -- whole taka
    original_price   BIGINT       CHECK (original_price > price),
    condition_grade  VARCHAR(20)  NOT NULL CHECK (condition_grade IN ('EXCELLENT', 'GOOD', 'FAIR')),
    condition_notes  VARCHAR(500),
    refurbished      BOOLEAN      NOT NULL DEFAULT FALSE,
    warranty_months  INTEGER      NOT NULL DEFAULT 0 CHECK (warranty_months >= 0),
    stock            INTEGER      NOT NULL CHECK (stock >= 0),
    district         VARCHAR(60)  NOT NULL,
    specs            JSONB        NOT NULL DEFAULT '[]',               -- [{"label": "...", "value": "..."}]
    status           VARCHAR(20)  NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED')),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_tenant ON products (tenant_id, created_at DESC);
CREATE INDEX idx_products_market ON products (status, category, created_at DESC);

CREATE TABLE product_images (
    id          BIGSERIAL PRIMARY KEY,
    product_id  BIGINT  NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    url         TEXT    NOT NULL,
    storage_key VARCHAR(255),                                          -- how the image storage finds the file again
    position    INTEGER NOT NULL                                       -- the lowest position is the cover
);

CREATE INDEX idx_product_images_product ON product_images (product_id, position);
