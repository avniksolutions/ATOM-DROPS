-- Tenants: every seller shop or repair centre is a tenant (shared schema, tenant_id column).
CREATE TABLE tenants (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    type        VARCHAR(20)  NOT NULL CHECK (type IN ('SHOP', 'REPAIR_CENTER')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id             BIGSERIAL PRIMARY KEY,
    tenant_id      BIGINT REFERENCES tenants (id),
    full_name      VARCHAR(120) NOT NULL,
    email          VARCHAR(190) NOT NULL UNIQUE,   -- always stored lower-case
    phone          VARCHAR(20),
    password_hash  VARCHAR(100),                   -- BCrypt; NULL for Google-only accounts
    google_id      VARCHAR(64) UNIQUE,
    avatar_url     TEXT,
    role           VARCHAR(20)  NOT NULL CHECK (role IN ('CUSTOMER', 'SELLER', 'REPAIRER', 'ADMIN')),
    status         VARCHAR(20)  NOT NULL CHECK (status IN ('ACTIVE', 'PENDING', 'REJECTED', 'SUSPENDED')),
    business_name  VARCHAR(150),
    district       VARCHAR(60),
    expertise      VARCHAR(150),
    review_note    TEXT,
    reviewed_by    BIGINT REFERENCES users (id),
    reviewed_at    TIMESTAMPTZ,
    last_login_at  TIMESTAMPTZ,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_role_status ON users (role, status);
CREATE INDEX idx_users_tenant ON users (tenant_id);

-- Refresh tokens are stored hashed (SHA-256) so a DB leak does not leak sessions.
CREATE TABLE refresh_tokens (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    remember    BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
