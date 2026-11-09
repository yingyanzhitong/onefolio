CREATE TABLE IF NOT EXISTS desktop_records (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 collection TEXT NOT NULL,
 row_id TEXT NOT NULL,
 data TEXT NOT NULL CHECK(json_valid(data)),
 PRIMARY KEY(tenant_id,collection,row_id)
);
CREATE INDEX IF NOT EXISTS desktop_selection_project ON desktop_records(tenant_id,collection,json_extract(data,'$.selectPhotoId'));
CREATE TABLE IF NOT EXISTS desktop_commits (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
 expected_version INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS desktop_commit_version BEFORE INSERT ON desktop_commits BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM tenants WHERE id=NEW.tenant_id AND version=NEW.expected_version)
 THEN RAISE(ABORT,'DESKTOP_VERSION_CONFLICT') END;
END;
