CREATE TABLE IF NOT EXISTS visitor_settings (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
 login_required INTEGER NOT NULL DEFAULT 0 CHECK(login_required IN (0,1))
);
CREATE TABLE IF NOT EXISTS visitor_accounts (
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 visitor_hash TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 PRIMARY KEY(tenant_id,visitor_hash)
);
CREATE TABLE IF NOT EXISTS visitor_blocks (
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(tenant_id,actor_id),
 CHECK(tenant_id<>actor_id)
);
