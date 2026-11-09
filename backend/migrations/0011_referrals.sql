CREATE TABLE referral_codes (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
 code TEXT NOT NULL UNIQUE
);
CREATE TABLE referrals (
 invitee_id TEXT PRIMARY KEY REFERENCES tenants(id),
 inviter_id TEXT NOT NULL REFERENCES tenants(id),
 created_at INTEGER NOT NULL,
 CHECK(invitee_id<>inviter_id)
);
CREATE INDEX referrals_inviter ON referrals(inviter_id,created_at);
CREATE TABLE referral_purchases (
 order_id TEXT PRIMARY KEY,
 invitee_id TEXT NOT NULL REFERENCES referrals(invitee_id),
 months INTEGER NOT NULL CHECK(months IN (3,6,12)),
 created_at INTEGER NOT NULL
);
CREATE TABLE referral_rewards (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 invitee_id TEXT NOT NULL REFERENCES referrals(invitee_id),
 kind TEXT NOT NULL CHECK(kind IN ('welcome','registration','purchase')),
 days INTEGER NOT NULL CHECK(days IN (3,7,15,30)),
 created_at INTEGER NOT NULL,
 applied_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX referral_rewards_owner ON referral_rewards(tenant_id,created_at,id);
CREATE TRIGGER apply_referral_reward AFTER UPDATE OF applied_at ON referral_rewards
WHEN OLD.applied_at=0 AND NEW.applied_at>0 BEGIN
 UPDATE tenants SET home_json=json_set(home_json,
 '$.memberStatus',CASE WHEN NEW.kind='welcome' THEN 1 ELSE COALESCE(json_extract(home_json,'$.memberStatus'),CASE plan WHEN 'basic' THEN 1 WHEN 'advanced' THEN 2 WHEN 'professional' THEN 3 ELSE 4 END) END,
 '$.membershipExpiresAt',strftime('%Y-%m-%dT%H:%M:%SZ',MAX(NEW.applied_at,COALESCE(unixepoch(json_extract(home_json,'$.membershipExpiresAt')),NEW.applied_at))+NEW.days*86400,'unixepoch')),
 version=version+1 WHERE id=NEW.tenant_id;
END;
