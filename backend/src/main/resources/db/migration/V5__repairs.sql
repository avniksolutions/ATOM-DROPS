CREATE TABLE repair_requests (
    id                   BIGSERIAL PRIMARY KEY,
    customer_id          BIGINT        NOT NULL REFERENCES users (id),
    requested_tenant_id  BIGINT        REFERENCES tenants (id),       -- set: only this repair shop sees the request
    tenant_id            BIGINT        REFERENCES tenants (id),       -- the shop whose quote was accepted
    category             VARCHAR(30)   NOT NULL,
    device               VARCHAR(150)  NOT NULL,
    problem              VARCHAR(2000) NOT NULL,
    district             VARCHAR(60)   NOT NULL,
    phone                VARCHAR(20)   NOT NULL,
    status               VARCHAR(20)   NOT NULL CHECK (status IN ('OPEN', 'ACCEPTED', 'IN_REPAIR', 'READY', 'COMPLETED', 'CANCELLED')),
    price                BIGINT        CHECK (price > 0),              -- whole taka, copied from the accepted quote
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK (status IN ('OPEN', 'CANCELLED') OR (tenant_id IS NOT NULL AND price IS NOT NULL))
);

CREATE INDEX idx_repairs_customer ON repair_requests (customer_id, created_at DESC);
CREATE INDEX idx_repairs_tenant ON repair_requests (tenant_id, created_at DESC);
CREATE INDEX idx_repairs_status ON repair_requests (status, created_at DESC);

CREATE TABLE repair_images (
    id           BIGSERIAL PRIMARY KEY,
    request_id   BIGINT NOT NULL REFERENCES repair_requests (id) ON DELETE CASCADE,
    url          TEXT   NOT NULL,
    storage_key  VARCHAR(255)
);

CREATE INDEX idx_repair_images_request ON repair_images (request_id);

CREATE TABLE repair_quotes (
    id          BIGSERIAL PRIMARY KEY,
    request_id  BIGINT      NOT NULL REFERENCES repair_requests (id) ON DELETE CASCADE,
    tenant_id   BIGINT      NOT NULL REFERENCES tenants (id),
    price       BIGINT      NOT NULL CHECK (price > 0),
    days        INTEGER     NOT NULL CHECK (days BETWEEN 1 AND 90),
    message     VARCHAR(500),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (request_id, tenant_id)
);

-- The repair log: one row per status change, never edited.
CREATE TABLE repair_events (
    id          BIGSERIAL PRIMARY KEY,
    request_id  BIGINT      NOT NULL REFERENCES repair_requests (id) ON DELETE CASCADE,
    status      VARCHAR(20) NOT NULL,
    note        VARCHAR(500),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_repair_events_request ON repair_events (request_id);
