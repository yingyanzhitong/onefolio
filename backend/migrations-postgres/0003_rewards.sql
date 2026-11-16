ALTER TABLE work_access ADD COLUMN access_version BIGINT NOT NULL DEFAULT 1;
CREATE FUNCTION apply_referral_reward() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE account_version BIGINT;
BEGIN
  IF OLD.applied_at=0 AND NEW.applied_at>0 THEN
    UPDATE tenants SET member_status=CASE WHEN NEW.kind='welcome' THEN 1 ELSE COALESCE(member_status,
      CASE plan WHEN 'basic' THEN 1 WHEN 'advanced' THEN 2 WHEN 'professional' THEN 3 ELSE 4 END) END,
      membership_expires_at=GREATEST(NEW.applied_at,COALESCE(membership_expires_at,NEW.applied_at))+NEW.days*86400,
      version=version+1,updated_at=NEW.applied_at WHERE id=NEW.tenant_id AND status='active' RETURNING version INTO account_version;
    IF NOT FOUND THEN RAISE EXCEPTION 'REWARD_ACCOUNT_INACTIVE'; END IF;
    UPDATE home_settings SET profile=profile-'_membershipExpiresAt',content_version=account_version,
      appearance=jsonb_set(appearance,'{_sourceFields}',(SELECT jsonb_agg(DISTINCT value)
        FROM jsonb_array_elements(COALESCE(appearance->'_sourceFields','[]') || '["memberStatus","membershipExpiresAt"]')))
      WHERE tenant_id=NEW.tenant_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER apply_referral_reward AFTER UPDATE OF applied_at ON referral_rewards
  FOR EACH ROW EXECUTE FUNCTION apply_referral_reward();
