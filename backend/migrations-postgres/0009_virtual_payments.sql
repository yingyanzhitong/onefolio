CREATE TABLE virtual_payment_orders (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 request_key TEXT NOT NULL,
 openid TEXT NOT NULL,
 product_id TEXT NOT NULL,
 product JSONB NOT NULL,
 price_fen INTEGER NOT NULL CHECK(price_fen>0),
 sale_price_fen INTEGER NOT NULL CHECK(sale_price_fen>0 AND sale_price_fen<=price_fen),
 quantity INTEGER NOT NULL CHECK(quantity>0),
 environment INTEGER NOT NULL CHECK(environment IN (0,1)),
 action TEXT NOT NULL CHECK(action IN ('membership','renew','upgrade','storage')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','delivered','refunded','closed')),
 wx_order_id TEXT UNIQUE,
 created_at BIGINT NOT NULL,
 paid_at BIGINT,
 delivered_at BIGINT,
 starts_at BIGINT,
 expires_at BIGINT,
 revoked_at BIGINT,
 checked_at BIGINT NOT NULL DEFAULT 0,
 provider_notified_at BIGINT,
 UNIQUE(tenant_id,request_key)
);
CREATE INDEX virtual_payment_pending ON virtual_payment_orders(status,checked_at,created_at);
CREATE INDEX virtual_payment_entitlements ON virtual_payment_orders(tenant_id,status,expires_at);
CREATE TABLE virtual_payment_baselines (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
 baseline_state JSONB NOT NULL,
 applied_state JSONB NOT NULL
);
ALTER TABLE tenants ADD COLUMN payment_quota_limit BIGINT CHECK(payment_quota_limit>0);

CREATE OR REPLACE FUNCTION account_upload_quota() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  UPDATE tenants SET reserved_bytes=reserved_bytes+NEW.expected_size WHERE id=NEW.tenant_id
   AND used_bytes+reserved_bytes+NEW.expected_size<=LEAST(quota_bytes,COALESCE(payment_quota_limit,quota_bytes)) AND status='active';
  IF NOT FOUND THEN RAISE EXCEPTION 'QUOTA_EXCEEDED'; END IF;
 ELSE
  IF OLD.status='reserved' AND NEW.status IN ('complete','expired') THEN
   UPDATE tenants SET reserved_bytes=reserved_bytes-OLD.expected_size,
    used_bytes=used_bytes+CASE WHEN NEW.status='complete' THEN OLD.expected_size ELSE 0 END WHERE id=OLD.tenant_id;
  END IF;
  IF OLD.released_at IS NULL AND NEW.released_at IS NOT NULL AND OLD.status='complete' THEN
   UPDATE tenants SET used_bytes=used_bytes-OLD.expected_size WHERE id=OLD.tenant_id;
  END IF;
 END IF;
 RETURN NEW;
END $$;
