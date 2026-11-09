CREATE TABLE work_access (
 actor_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 home_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 work_id TEXT NOT NULL,
 credential_hash TEXT NOT NULL,
 granted_at INTEGER NOT NULL,
 PRIMARY KEY(actor_id,home_id,work_id)
);
