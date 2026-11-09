CREATE TABLE IF NOT EXISTS visitors (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 visitor_hash TEXT NOT NULL,
 first_seen INTEGER NOT NULL,
 PRIMARY KEY(tenant_id,visitor_hash)
);
CREATE TABLE IF NOT EXISTS visitor_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 tenant_id TEXT NOT NULL,
 visitor_hash TEXT NOT NULL,
 request_key TEXT NOT NULL,
 happened_at INTEGER NOT NULL,
 UNIQUE(tenant_id,visitor_hash,request_key),
 FOREIGN KEY(tenant_id,visitor_hash) REFERENCES visitors(tenant_id,visitor_hash)
);
CREATE INDEX IF NOT EXISTS visitor_events_time ON visitor_events(tenant_id,happened_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS visitor_events_person ON visitor_events(tenant_id,visitor_hash,happened_at);
