CREATE TABLE storage_expansion_requests (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 additional_gib INTEGER NOT NULL CHECK(additional_gib IN (20,50,100,500)),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','applied','cancelled')),
 created_at INTEGER NOT NULL,
 resolved_at INTEGER,
 quota_before_bytes INTEGER,
 quota_after_bytes INTEGER,
 UNIQUE(tenant_id,request_key)
);
CREATE UNIQUE INDEX storage_expansion_pending ON storage_expansion_requests(tenant_id) WHERE status='pending';
CREATE INDEX storage_expansion_history ON storage_expansion_requests(tenant_id,created_at,id);
