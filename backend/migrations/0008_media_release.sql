ALTER TABLE uploads ADD COLUMN released_at INTEGER;
CREATE TABLE media_deletions (
 upload_id TEXT PRIMARY KEY REFERENCES uploads(id),
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 object_key TEXT NOT NULL,
 queued_at INTEGER NOT NULL,
 attempted_at INTEGER,
 attempts INTEGER NOT NULL DEFAULT 0,
 generation INTEGER NOT NULL DEFAULT 1,
 deleted_at INTEGER
);
CREATE INDEX media_deletions_pending ON media_deletions(deleted_at,attempted_at,queued_at);
CREATE TRIGGER release_upload_quota AFTER UPDATE OF released_at ON uploads
WHEN OLD.released_at IS NULL AND NEW.released_at IS NOT NULL AND OLD.status='complete' BEGIN
 UPDATE tenants SET used_bytes=used_bytes-OLD.expected_size WHERE id=OLD.tenant_id;
END;
CREATE TRIGGER prevent_invalid_media_release BEFORE UPDATE OF released_at ON uploads
WHEN (OLD.released_at IS NOT NULL AND NEW.released_at IS NOT OLD.released_at)
 OR (NEW.released_at IS NOT NULL AND OLD.status<>'complete') BEGIN
 SELECT RAISE(ABORT,'MEDIA_RELEASE_ALREADY_CLOSED');
END;
