CREATE TABLE IF NOT EXISTS password_accounts (
 phone TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 password_hash TEXT NOT NULL,
 disabled INTEGER NOT NULL DEFAULT 0 CHECK(disabled IN (0,1))
);
CREATE TABLE IF NOT EXISTS auth_attempts (
 key TEXT PRIMARY KEY,
 window_start INTEGER NOT NULL,
 attempts INTEGER NOT NULL CHECK(attempts > 0)
);
CREATE INDEX IF NOT EXISTS auth_attempts_window ON auth_attempts(window_start);
CREATE TABLE IF NOT EXISTS legal_documents (
 id TEXT PRIMARY KEY CHECK(id IN ('terms','privacy')),
 title TEXT NOT NULL,
 html TEXT NOT NULL,
 version TEXT NOT NULL
);
