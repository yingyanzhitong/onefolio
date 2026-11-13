CREATE TABLE collaboration_members (
 owner_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 member_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 permission TEXT NOT NULL CHECK(permission IN ('full','limited')),
 created_at BIGINT NOT NULL,
 PRIMARY KEY(owner_id,member_id),
 CHECK(owner_id<>member_id)
);
CREATE INDEX collaboration_member_workspaces ON collaboration_members(member_id,owner_id);
CREATE TABLE collaboration_invitations (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE,
 permission TEXT NOT NULL CHECK(permission IN ('full','limited')),
 created_at BIGINT NOT NULL,
 expires_at BIGINT NOT NULL,
 revoked_at BIGINT,
 accepted_by TEXT REFERENCES tenants(id) ON DELETE SET NULL,
 accepted_at BIGINT
);
CREATE INDEX collaboration_owner_invites ON collaboration_invitations(owner_id,created_at);
ALTER TABLE sessions ADD COLUMN workspace_id TEXT REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE sessions ADD COLUMN workspace_auth_version BIGINT;
ALTER TABLE sessions ADD CONSTRAINT sessions_workspace_scope CHECK (
 (workspace_id IS NULL AND workspace_auth_version IS NULL)
 OR (workspace_id IS NOT NULL AND workspace_auth_version IS NOT NULL AND workspace_auth_version>=0 AND auth_version=-1)
);
