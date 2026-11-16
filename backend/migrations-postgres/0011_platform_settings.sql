CREATE TABLE platform_settings (
 id SMALLINT PRIMARY KEY CHECK(id=1),
 web_app_url TEXT NOT NULL,
 version BIGINT NOT NULL CHECK(version>0),
 updated_by TEXT REFERENCES tenants(id) ON DELETE SET NULL,
 updated_at BIGINT NOT NULL
);
