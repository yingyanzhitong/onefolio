CREATE TABLE feedbacks (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 content TEXT NOT NULL,
 image_ids_json TEXT NOT NULL DEFAULT '[]',
 diagnostics_json TEXT NOT NULL,
 account_json TEXT NOT NULL,
 server_json TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 UNIQUE(tenant_id,request_key)
);
CREATE INDEX feedbacks_created ON feedbacks(created_at,id);
