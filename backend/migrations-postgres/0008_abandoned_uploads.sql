ALTER TABLE media_deletions ADD COLUMN reason TEXT NOT NULL DEFAULT 'explicit-release'
  CHECK (reason IN ('explicit-release','abandoned-upload'));
CREATE INDEX uploads_abandoned_candidates ON uploads(created_at,tenant_id,id)
  WHERE status='complete' AND released_at IS NULL;
