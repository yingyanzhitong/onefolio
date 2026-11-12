CREATE INDEX tenants_closure_due ON tenants(closure_due_at) WHERE status='closing';
CREATE INDEX uploads_expiry ON uploads(status,expires_at);
CREATE UNIQUE INDEX uploads_owner_id ON uploads(tenant_id,id);
CREATE INDEX media_deletions_pending ON media_deletions(deleted_at,attempted_at,queued_at);
CREATE INDEX visitor_events_time ON visitor_events(tenant_id,happened_at DESC,id DESC);
CREATE INDEX visitor_events_person ON visitor_events(tenant_id,visitor_hash,happened_at);
CREATE INDEX resource_likes_list ON resource_likes(actor_id,home_id,kind,liked,liked_at DESC);
CREATE UNIQUE INDEX storage_expansion_pending ON storage_expansion_requests(tenant_id) WHERE status='pending';
CREATE INDEX storage_expansion_history ON storage_expansion_requests(tenant_id,created_at,id);
CREATE INDEX referrals_inviter ON referrals(inviter_id,created_at);
CREATE INDEX referral_rewards_owner ON referral_rewards(tenant_id,created_at,id);
CREATE INDEX example_category_order ON example_entries(category_id,position,id);
ALTER TABLE work_media ADD FOREIGN KEY(tenant_id,upload_id) REFERENCES uploads(tenant_id,id);
ALTER TABLE works ADD FOREIGN KEY(tenant_id,cover_upload_id) REFERENCES uploads(tenant_id,id);
ALTER TABLE work_access ADD FOREIGN KEY(home_id,work_id) REFERENCES works(tenant_id,id) ON DELETE CASCADE;
ALTER TABLE selection_links ADD FOREIGN KEY(tenant_id,project_id) REFERENCES selection_projects(tenant_id,id) ON DELETE CASCADE;
ALTER TABLE selection_submissions ADD FOREIGN KEY(tenant_id,project_id) REFERENCES selection_projects(tenant_id,id) ON DELETE CASCADE;
ALTER TABLE media_deletions ADD FOREIGN KEY(tenant_id,upload_id) REFERENCES uploads(tenant_id,id);

CREATE FUNCTION check_upload_transition() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.status<>'reserved' OR NEW.released_at IS NOT NULL THEN
      RAISE EXCEPTION 'INVALID_UPLOAD_STATE';
    END IF;
  ELSE
    IF (NEW.tenant_id,NEW.expected_size,NEW.object_key,NEW.staging_key) IS DISTINCT FROM
       (OLD.tenant_id,OLD.expected_size,OLD.object_key,OLD.staging_key) THEN
      RAISE EXCEPTION 'UPLOAD_IDENTITY_IMMUTABLE';
    END IF;
    IF OLD.status<>'reserved' AND NEW.status<>OLD.status THEN
      RAISE EXCEPTION 'UPLOAD_ALREADY_CLOSED';
    END IF;
    IF (OLD.released_at IS NOT NULL AND NEW.released_at IS DISTINCT FROM OLD.released_at)
       OR (NEW.released_at IS NOT NULL AND OLD.status<>'complete') THEN
      RAISE EXCEPTION 'MEDIA_RELEASE_ALREADY_CLOSED';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER upload_transition BEFORE INSERT OR UPDATE ON uploads
  FOR EACH ROW EXECUTE FUNCTION check_upload_transition();

CREATE FUNCTION account_upload_quota() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    UPDATE tenants SET reserved_bytes=reserved_bytes+NEW.expected_size WHERE id=NEW.tenant_id
      AND used_bytes+reserved_bytes+NEW.expected_size<=quota_bytes AND status='active';
    IF NOT FOUND THEN RAISE EXCEPTION 'QUOTA_EXCEEDED'; END IF;
  ELSE
    IF OLD.status='reserved' AND NEW.status IN ('complete','expired') THEN
      UPDATE tenants SET reserved_bytes=reserved_bytes-OLD.expected_size,
        used_bytes=used_bytes+CASE WHEN NEW.status='complete' THEN OLD.expected_size ELSE 0 END
        WHERE id=OLD.tenant_id;
    END IF;
    IF OLD.released_at IS NULL AND NEW.released_at IS NOT NULL AND OLD.status='complete' THEN
      UPDATE tenants SET used_bytes=used_bytes-OLD.expected_size WHERE id=OLD.tenant_id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
-- AFTER INSERT runs only for inserted rows, avoiding quota leaks on conflict retries.
CREATE TRIGGER upload_quota AFTER INSERT OR UPDATE ON uploads
  FOR EACH ROW EXECUTE FUNCTION account_upload_quota();

CREATE FUNCTION check_desktop_version() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE actual BIGINT;
BEGIN
  SELECT version INTO actual FROM tenants WHERE id=NEW.tenant_id FOR UPDATE;
  IF actual IS DISTINCT FROM NEW.expected_version THEN RAISE EXCEPTION 'DESKTOP_VERSION_CONFLICT'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER desktop_commit_version BEFORE INSERT OR UPDATE ON desktop_commits
  FOR EACH ROW EXECUTE FUNCTION check_desktop_version();
