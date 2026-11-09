CREATE TABLE IF NOT EXISTS desktop_wechat_logins (
 id TEXT PRIMARY KEY,
 poll_hash TEXT NOT NULL,
 nonce TEXT NOT NULL,
 verification_code TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','scanned','approved','claimed','denied','cancelled')),
 tenant_id TEXT REFERENCES tenants(id),
 session_hash TEXT,
 session_expires_at INTEGER,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 claimed_at INTEGER
);
CREATE INDEX IF NOT EXISTS desktop_wechat_expiry ON desktop_wechat_logins(expires_at);
