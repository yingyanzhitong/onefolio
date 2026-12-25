ALTER TABLE uploads ADD COLUMN preview_attempted_at BIGINT, ADD COLUMN preview_ready_at BIGINT;
CREATE INDEX uploads_pending_previews ON uploads (preview_attempted_at NULLS FIRST, created_at)
  WHERE status='complete' AND released_at IS NULL AND preview_ready_at IS NULL
  AND mime LIKE 'image/%' AND expected_size>33554432;
