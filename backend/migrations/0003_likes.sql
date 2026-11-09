CREATE TABLE IF NOT EXISTS resource_likes (
 actor_id TEXT NOT NULL REFERENCES tenants(id),
 home_id TEXT NOT NULL REFERENCES tenants(id),
 kind TEXT NOT NULL CHECK(kind IN ('work','service')),
 resource_id TEXT NOT NULL,
 liked INTEGER NOT NULL CHECK(liked IN (0,1)),
 liked_at INTEGER NOT NULL,
 PRIMARY KEY(actor_id,home_id,kind,resource_id)
);
CREATE INDEX IF NOT EXISTS resource_likes_list ON resource_likes(actor_id,home_id,kind,liked,liked_at DESC);
CREATE TABLE IF NOT EXISTS likes_shares (
 actor_id TEXT NOT NULL REFERENCES tenants(id),
 home_id TEXT NOT NULL REFERENCES tenants(id),
 share_key TEXT NOT NULL UNIQUE,
 PRIMARY KEY(actor_id,home_id)
);
