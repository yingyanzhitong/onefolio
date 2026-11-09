CREATE TABLE feedback_uploads (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 original_name TEXT NOT NULL,
 mime TEXT NOT NULL CHECK(mime IN ('image/jpeg','image/png','image/webp')),
 expected_size INTEGER NOT NULL CHECK(expected_size>0 AND expected_size<=5242880),
 staging_key TEXT NOT NULL UNIQUE,
 object_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'reserved' CHECK(status IN ('reserved','complete','expired')),
 authorization_expires_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 feedback_id TEXT REFERENCES feedbacks(id) ON DELETE SET NULL,
 lease_token TEXT,
 lease_until INTEGER,
 staging_deleted_at INTEGER,
 deleted_at INTEGER,
 UNIQUE(tenant_id,request_key)
);
CREATE INDEX feedback_uploads_expiry ON feedback_uploads(deleted_at,expires_at);
