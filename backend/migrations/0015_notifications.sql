CREATE TABLE IF NOT EXISTS account_notifications (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 event_key TEXT NOT NULL,
 title TEXT NOT NULL,
 content TEXT NOT NULL,
 destination TEXT NOT NULL CHECK(destination IN ('','membership','referrals','storage')),
 created_at INTEGER NOT NULL,
 read_at INTEGER NOT NULL DEFAULT 0,
 UNIQUE(tenant_id,event_key)
);
CREATE INDEX IF NOT EXISTS notifications_owner ON account_notifications(tenant_id,id DESC);
CREATE INDEX IF NOT EXISTS notifications_unread ON account_notifications(tenant_id,id) WHERE read_at=0;
