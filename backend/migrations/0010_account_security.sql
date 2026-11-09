CREATE TABLE IF NOT EXISTS account_security (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
 password_changed_at INTEGER NOT NULL DEFAULT 0,
 closure_requested_at INTEGER NOT NULL DEFAULT 0,
 closure_due_at INTEGER NOT NULL DEFAULT 0,
 published_before_closure INTEGER NOT NULL DEFAULT 0,
 closed_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS account_closure_due ON account_security(closure_due_at,closure_requested_at);
