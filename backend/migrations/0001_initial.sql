PRAGMA foreign_keys = ON;
CREATE TABLE tenants (
 id TEXT PRIMARY KEY,
 plan TEXT NOT NULL CHECK(plan IN ('basic','advanced','professional','team')),
 home_json TEXT NOT NULL CHECK(json_valid(home_json)),
 version INTEGER NOT NULL DEFAULT 1,
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
 quota_bytes INTEGER NOT NULL CHECK(quota_bytes > 0),
 used_bytes INTEGER NOT NULL DEFAULT 0 CHECK(used_bytes >= 0),
 reserved_bytes INTEGER NOT NULL DEFAULT 0 CHECK(reserved_bytes >= 0),
 CHECK(used_bytes + reserved_bytes <= quota_bytes)
);
CREATE TABLE access_codes (
 code_hash TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 expires_at INTEGER NOT NULL,
 used_at INTEGER
);
CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE wechat_accounts (
 app_id TEXT NOT NULL,
 open_id TEXT NOT NULL,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 PRIMARY KEY(app_id,open_id)
);
CREATE TABLE uploads (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 original_name TEXT NOT NULL,
 mime TEXT NOT NULL,
 expected_size INTEGER NOT NULL CHECK(expected_size > 0),
 staging_key TEXT NOT NULL UNIQUE,
 object_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'reserved' CHECK(status IN ('reserved','complete','expired')),
 url TEXT,
 lease_token TEXT,
 lease_until INTEGER,
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 UNIQUE(tenant_id,request_key)
);
CREATE INDEX uploads_expiry ON uploads(status,expires_at);
CREATE TRIGGER reserve_upload BEFORE INSERT ON uploads BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM tenants WHERE id=NEW.tenant_id
  AND used_bytes + reserved_bytes + NEW.expected_size <= quota_bytes
 ) THEN RAISE(ABORT,'QUOTA_EXCEEDED') END;
END;
CREATE TRIGGER add_reservation AFTER INSERT ON uploads BEGIN
 UPDATE tenants SET reserved_bytes=reserved_bytes+NEW.expected_size WHERE id=NEW.tenant_id;
END;
CREATE TRIGGER close_reservation AFTER UPDATE OF status ON uploads
WHEN OLD.status='reserved' AND NEW.status IN ('complete','expired') BEGIN
 UPDATE tenants SET reserved_bytes=reserved_bytes-OLD.expected_size,
 used_bytes=used_bytes+CASE WHEN NEW.status='complete' THEN OLD.expected_size ELSE 0 END
 WHERE id=OLD.tenant_id;
END;
CREATE TRIGGER prevent_reopen BEFORE UPDATE OF status ON uploads
WHEN OLD.status<>'reserved' AND NEW.status<>OLD.status BEGIN
 SELECT RAISE(ABORT,'UPLOAD_ALREADY_CLOSED');
END;
