ALTER TABLE tenants ADD COLUMN role TEXT NOT NULL DEFAULT 'user'
  CHECK(role IN ('user','admin'));
CREATE INDEX tenants_registered ON tenants(created_at DESC,id);

CREATE TABLE admin_account_changes (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  request_key TEXT NOT NULL,
  input JSONB NOT NULL,
  before_state JSONB NOT NULL,
  after_state JSONB NOT NULL,
  created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT,
  UNIQUE(actor_id,request_key)
);
CREATE INDEX admin_account_changes_owner ON admin_account_changes(tenant_id,created_at DESC,id DESC);
