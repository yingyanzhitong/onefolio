CREATE TABLE IF NOT EXISTS schema_migrations (
 version TEXT PRIMARY KEY,
 checksum TEXT NOT NULL,
 applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE tenants (
 id TEXT PRIMARY KEY,
 plan TEXT NOT NULL CHECK(plan IN ('basic','advanced','professional','team')),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','closing','closed')),
 auth_version BIGINT NOT NULL DEFAULT 1,
 version BIGINT NOT NULL DEFAULT 1,
 wechat_app_id TEXT,
 wechat_open_id TEXT,
 phone TEXT UNIQUE,
 password_hash TEXT,
 password_disabled INTEGER NOT NULL DEFAULT 0 CHECK(password_disabled IN (0,1)),
 member_status INTEGER,
 membership_expires_at BIGINT,
 quota_bytes BIGINT NOT NULL CHECK(quota_bytes>0),
 used_bytes BIGINT NOT NULL DEFAULT 0 CHECK(used_bytes>=0),
 reserved_bytes BIGINT NOT NULL DEFAULT 0 CHECK(reserved_bytes>=0),
 password_changed_at BIGINT NOT NULL DEFAULT 0,
 closure_requested_at BIGINT NOT NULL DEFAULT 0,
 closure_due_at BIGINT NOT NULL DEFAULT 0,
 published_before_closure INTEGER NOT NULL DEFAULT 0,
 closed_at BIGINT NOT NULL DEFAULT 0,
 business_settings JSONB NOT NULL DEFAULT '{}',
 notification_settings JSONB NOT NULL DEFAULT '{}',
 created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT,
 updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT,
 UNIQUE(wechat_app_id,wechat_open_id),
 CHECK(used_bytes+reserved_bytes<=quota_bytes)
);
CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY,
 tenant_id TEXT REFERENCES tenants(id),
 auth_version BIGINT NOT NULL DEFAULT 1,
 login_ticket_hash TEXT UNIQUE,
 ticket_expires_at BIGINT,
 created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT,
 expires_at BIGINT NOT NULL,
 revoked_at BIGINT NOT NULL DEFAULT 0,
 CHECK(tenant_id IS NOT NULL OR revoked_at>0)
);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE INDEX sessions_owner ON sessions(tenant_id,revoked_at);
CREATE TABLE home_settings (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
 profile JSONB NOT NULL DEFAULT '{}',
 appearance JSONB NOT NULL DEFAULT '{}',
 categories JSONB NOT NULL DEFAULT '[]',
 collections JSONB NOT NULL DEFAULT '[]',
 navigation JSONB NOT NULL DEFAULT '[]',
 hero_media JSONB NOT NULL DEFAULT '{}',
 content_version BIGINT NOT NULL DEFAULT 1,
 permission_version BIGINT NOT NULL DEFAULT 1,
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
 updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT
);
CREATE TABLE works (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 id TEXT NOT NULL,
 collection_id TEXT,
 name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 cover_upload_id TEXT,
 cover_object_key TEXT,
 published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)),
 pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1)),
 sort_order NUMERIC(24,8) NOT NULL DEFAULT 0,
 access_password_hash TEXT,
 access_version BIGINT NOT NULL DEFAULT 1,
 display_settings JSONB NOT NULL DEFAULT '{}',
 metadata JSONB NOT NULL DEFAULT '{}',
 created_at BIGINT NOT NULL,
 updated_at BIGINT NOT NULL,
 version BIGINT NOT NULL DEFAULT 1,
 request_key TEXT,
 PRIMARY KEY(tenant_id,id),
 UNIQUE(tenant_id,request_key)
);
CREATE INDEX works_owner_page ON works(tenant_id,published,pinned DESC,sort_order,id);
CREATE INDEX works_owner_updated ON works(tenant_id,updated_at DESC,id);
CREATE TABLE work_media (
 tenant_id TEXT NOT NULL,
 work_id TEXT NOT NULL,
 id TEXT NOT NULL,
 upload_id TEXT,
 kind INTEGER NOT NULL CHECK(kind IN (0,1,2)),
 object_key TEXT,
 sort_order INTEGER NOT NULL,
 metadata JSONB NOT NULL DEFAULT '{}',
 PRIMARY KEY(tenant_id,work_id,id),
 FOREIGN KEY(tenant_id,work_id) REFERENCES works(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX work_media_page ON work_media(tenant_id,work_id,sort_order,id);
CREATE INDEX work_media_upload ON work_media(upload_id);
CREATE TABLE work_category_links (
 tenant_id TEXT NOT NULL,
 work_id TEXT NOT NULL,
 category_id TEXT NOT NULL,
 sort_order NUMERIC(24,8) NOT NULL DEFAULT 0,
 PRIMARY KEY(tenant_id,work_id,category_id),
 FOREIGN KEY(tenant_id,work_id) REFERENCES works(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX work_category_page ON work_category_links(tenant_id,category_id,sort_order,work_id);
CREATE TABLE service_packages (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 id TEXT NOT NULL,
 name TEXT NOT NULL,
 amount NUMERIC(18,2),
 deposit NUMERIC(18,2),
 published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)),
 sort_order INTEGER NOT NULL DEFAULT 0,
 metadata JSONB NOT NULL DEFAULT '{}',
 version BIGINT NOT NULL DEFAULT 1,
 PRIMARY KEY(tenant_id,id)
);
CREATE TABLE customers (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 id TEXT NOT NULL,
 name TEXT NOT NULL,
 phone TEXT,
 storage_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
 metadata JSONB NOT NULL DEFAULT '{}',
 version BIGINT NOT NULL DEFAULT 1,
 PRIMARY KEY(tenant_id,id)
);
CREATE INDEX customers_phone ON customers(tenant_id,phone);
CREATE TABLE customer_ledger (
 tenant_id TEXT NOT NULL,
 id TEXT NOT NULL,
 customer_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('recharge','consumption')),
 cents BIGINT NOT NULL CHECK(cents>0),
 request_key TEXT NOT NULL,
 created_at BIGINT NOT NULL,
 metadata JSONB NOT NULL DEFAULT '{}',
 PRIMARY KEY(tenant_id,id),
 UNIQUE(tenant_id,request_key),
 FOREIGN KEY(tenant_id,customer_id) REFERENCES customers(tenant_id,id)
);
CREATE TABLE schedules (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 id TEXT NOT NULL,
 customer_id TEXT,
 customer_name TEXT NOT NULL DEFAULT '',
 phone TEXT,
 start_at BIGINT,
 is_pending INTEGER NOT NULL DEFAULT 0 CHECK(is_pending IN (0,1)),
 metadata JSONB NOT NULL DEFAULT '{}',
 version BIGINT NOT NULL DEFAULT 1,
 PRIMARY KEY(tenant_id,id)
);
CREATE INDEX schedules_calendar ON schedules(tenant_id,is_pending,start_at,id);
CREATE TABLE bookings (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 id TEXT NOT NULL,
 status INTEGER NOT NULL DEFAULT 1,
 start_at BIGINT,
 metadata JSONB NOT NULL DEFAULT '{}',
 version BIGINT NOT NULL DEFAULT 1,
 PRIMARY KEY(tenant_id,id)
);
CREATE INDEX bookings_status ON bookings(tenant_id,status,start_at,id);
CREATE TABLE selection_projects (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 id TEXT NOT NULL,
 name TEXT NOT NULL,
 status INTEGER NOT NULL CHECK(status BETWEEN 1 AND 5),
 optional_total INTEGER NOT NULL DEFAULT 0 CHECK(optional_total>=0),
 add_photo_amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK(add_photo_amount>=0),
 metadata JSONB NOT NULL DEFAULT '{}',
 version BIGINT NOT NULL DEFAULT 1,
 PRIMARY KEY(tenant_id,id)
);
CREATE INDEX selection_projects_status ON selection_projects(tenant_id,status,id);
CREATE TABLE selection_photos (
 tenant_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 id TEXT NOT NULL,
 type INTEGER NOT NULL CHECK(type IN (0,2)),
 object_key TEXT,
 selected INTEGER NOT NULL DEFAULT 0 CHECK(selected IN (0,1)),
 note TEXT NOT NULL DEFAULT '',
 labels JSONB NOT NULL DEFAULT '[]',
 sort_order NUMERIC(24,8) NOT NULL DEFAULT 0,
 metadata JSONB NOT NULL DEFAULT '{}',
 PRIMARY KEY(tenant_id,id),
 FOREIGN KEY(tenant_id,project_id) REFERENCES selection_projects(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX selection_photos_page ON selection_photos(tenant_id,project_id,type,sort_order,id);
CREATE INDEX selection_photos_selected ON selection_photos(tenant_id,project_id,selected,id);
CREATE TABLE notifications (
 id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 event_key TEXT NOT NULL,
 kind TEXT NOT NULL,
 title TEXT NOT NULL,
 content TEXT NOT NULL,
 path TEXT NOT NULL DEFAULT '',
 destination TEXT NOT NULL DEFAULT '',
 payload JSONB NOT NULL DEFAULT '{}',
 created_at BIGINT NOT NULL,
 visible_at BIGINT NOT NULL,
 read_at BIGINT NOT NULL DEFAULT 0,
 wechat_state TEXT NOT NULL DEFAULT 'skipped' CHECK(wechat_state IN ('pending','waiting','sending','sent','failed','uncertain','skipped')),
 due_at BIGINT,
 expires_at BIGINT,
 sent_at BIGINT NOT NULL DEFAULT 0,
 attempts INTEGER NOT NULL DEFAULT 0,
 lease_token TEXT,
 lease_until BIGINT NOT NULL DEFAULT 0,
 result_code TEXT,
 UNIQUE(tenant_id,event_key)
);
CREATE INDEX notifications_unread ON notifications(tenant_id,id DESC) WHERE read_at=0;
CREATE INDEX notifications_owner ON notifications(tenant_id,id DESC);
CREATE INDEX notifications_due ON notifications(wechat_state,due_at);
CREATE TABLE wechat_subscriptions (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 kind TEXT NOT NULL,
 template_id TEXT NOT NULL,
 open_id TEXT NOT NULL,
 created_at BIGINT NOT NULL,
 state TEXT NOT NULL DEFAULT 'available' CHECK(state IN ('available','reserved','consumed')),
 notification_id BIGINT REFERENCES notifications(id) ON DELETE SET NULL,
 PRIMARY KEY(tenant_id,request_key)
);
CREATE INDEX wechat_subscriptions_available ON wechat_subscriptions(tenant_id,template_id,state,created_at);
CREATE TABLE feedbacks (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 content TEXT NOT NULL,
 images JSONB NOT NULL DEFAULT '[]',
 status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','processing','resolved','closed')),
 diagnostics JSONB NOT NULL DEFAULT '{}',
 account_snapshot JSONB NOT NULL DEFAULT '{}',
 server_snapshot JSONB NOT NULL DEFAULT '{}',
 created_at BIGINT NOT NULL,
 updated_at BIGINT NOT NULL,
 UNIQUE(tenant_id,request_key)
);
CREATE INDEX feedbacks_created ON feedbacks(created_at,id);

CREATE TABLE desktop_commits (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
 expected_version BIGINT NOT NULL
);
CREATE TABLE uploads (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 original_name TEXT NOT NULL,
 mime TEXT NOT NULL,
 expected_size BIGINT NOT NULL CHECK(expected_size > 0),
 staging_key TEXT NOT NULL UNIQUE,
 object_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'reserved' CHECK(status IN ('reserved','complete','expired')),
 url TEXT,
 lease_token TEXT,
 lease_until BIGINT,
 expires_at BIGINT NOT NULL,
 created_at BIGINT NOT NULL, released_at BIGINT,
 UNIQUE(tenant_id,request_key)
);
CREATE TABLE media_deletions (
 upload_id TEXT PRIMARY KEY REFERENCES uploads(id),
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 object_key TEXT NOT NULL,
 queued_at BIGINT NOT NULL,
 attempted_at BIGINT,
 attempts BIGINT NOT NULL DEFAULT 0,
 generation BIGINT NOT NULL DEFAULT 1,
 deleted_at BIGINT
);
CREATE TABLE work_access (
 actor_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 home_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 work_id TEXT NOT NULL,
 credential_hash TEXT NOT NULL,
 granted_at BIGINT NOT NULL,
 PRIMARY KEY(actor_id,home_id,work_id)
);
CREATE TABLE visitors (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 visitor_hash TEXT NOT NULL,
 first_seen BIGINT NOT NULL,
 PRIMARY KEY(tenant_id,visitor_hash)
);
CREATE TABLE visitor_events (
 id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
 tenant_id TEXT NOT NULL,
 visitor_hash TEXT NOT NULL,
 request_key TEXT NOT NULL,
 happened_at BIGINT NOT NULL,
 UNIQUE(tenant_id,visitor_hash,request_key),
 FOREIGN KEY(tenant_id,visitor_hash) REFERENCES visitors(tenant_id,visitor_hash)
);
CREATE TABLE visitor_accounts (
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 visitor_hash TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 PRIMARY KEY(tenant_id,visitor_hash)
);
CREATE TABLE visitor_settings (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
 login_required BIGINT NOT NULL DEFAULT 0 CHECK(login_required IN (0,1))
);
CREATE TABLE visitor_blocks (
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 created_at BIGINT NOT NULL,
 PRIMARY KEY(tenant_id,actor_id),
 CHECK(tenant_id<>actor_id)
);
CREATE TABLE resource_likes (
 actor_id TEXT NOT NULL REFERENCES tenants(id),
 home_id TEXT NOT NULL REFERENCES tenants(id),
 kind TEXT NOT NULL CHECK(kind IN ('work','service')),
 resource_id TEXT NOT NULL,
 liked BIGINT NOT NULL CHECK(liked IN (0,1)),
 liked_at BIGINT NOT NULL,
 PRIMARY KEY(actor_id,home_id,kind,resource_id)
);
CREATE TABLE likes_shares (
 actor_id TEXT NOT NULL REFERENCES tenants(id),
 home_id TEXT NOT NULL REFERENCES tenants(id),
 share_key TEXT NOT NULL UNIQUE,
 PRIMARY KEY(actor_id,home_id)
);
CREATE TABLE storage_expansion_requests (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 request_key TEXT NOT NULL,
 additional_gib BIGINT NOT NULL CHECK(additional_gib IN (20,50,100,500)),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','applied','cancelled')),
 created_at BIGINT NOT NULL,
 resolved_at BIGINT,
 quota_before_bytes BIGINT,
 quota_after_bytes BIGINT,
 UNIQUE(tenant_id,request_key)
);
CREATE TABLE selection_links (
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL,
 share_key TEXT NOT NULL UNIQUE,
 created_at BIGINT NOT NULL,
 expires_at BIGINT NOT NULL,
 url_link TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(tenant_id,project_id)
);
CREATE TABLE selection_access (
 token_hash TEXT PRIMARY KEY,
 share_key TEXT NOT NULL REFERENCES selection_links(share_key) ON DELETE CASCADE ON UPDATE CASCADE,
 credential_hash TEXT NOT NULL,
 expires_at BIGINT NOT NULL
);
CREATE TABLE selection_submissions (
 tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL,
 request_key TEXT NOT NULL,
 content_hash TEXT NOT NULL,
 selected_total BIGINT NOT NULL,
 extra_amount NUMERIC(18,2) NOT NULL,
 submitted_at BIGINT NOT NULL,
 PRIMARY KEY(tenant_id,project_id,request_key)
);
CREATE TABLE referral_codes (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
 code TEXT NOT NULL UNIQUE
);
CREATE TABLE referrals (
 invitee_id TEXT PRIMARY KEY REFERENCES tenants(id),
 inviter_id TEXT NOT NULL REFERENCES tenants(id),
 created_at BIGINT NOT NULL,
 CHECK(invitee_id<>inviter_id)
);
CREATE TABLE referral_purchases (
 order_id TEXT PRIMARY KEY,
 invitee_id TEXT NOT NULL REFERENCES referrals(invitee_id),
 months BIGINT NOT NULL CHECK(months IN (3,6,12)),
 created_at BIGINT NOT NULL
);
CREATE TABLE referral_rewards (
 id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL REFERENCES tenants(id),
 invitee_id TEXT NOT NULL REFERENCES referrals(invitee_id),
 kind TEXT NOT NULL CHECK(kind IN ('welcome','registration','purchase')),
 days BIGINT NOT NULL CHECK(days IN (3,7,15,30)),
 created_at BIGINT NOT NULL,
 applied_at BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE example_categories (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 position BIGINT NOT NULL
);
CREATE TABLE example_entries (
 id TEXT PRIMARY KEY,
 category_id TEXT NOT NULL REFERENCES example_categories(id),
 home_id TEXT NOT NULL REFERENCES tenants(id),
 image_url TEXT NOT NULL,
 home_name TEXT NOT NULL,
 synopsis TEXT NOT NULL,
 position BIGINT NOT NULL
);
CREATE TABLE legal_documents (
 id TEXT PRIMARY KEY CHECK(id IN ('terms','privacy')),
 title TEXT NOT NULL,
 html TEXT NOT NULL,
 version TEXT NOT NULL
);
