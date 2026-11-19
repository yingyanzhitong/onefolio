CREATE TABLE home_follows (
 id BIGINT GENERATED ALWAYS AS IDENTITY,
 follower_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 home_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 PRIMARY KEY(follower_id,home_id),
 CHECK(follower_id<>home_id)
);
CREATE INDEX home_follows_by_follower ON home_follows(follower_id,id DESC);
CREATE INDEX home_follows_by_home ON home_follows(home_id,id DESC);

CREATE TABLE work_publications (
 home_id TEXT NOT NULL,
 work_id TEXT NOT NULL,
 PRIMARY KEY(home_id,work_id),
 FOREIGN KEY(home_id,work_id) REFERENCES works(tenant_id,id) ON DELETE CASCADE
);

-- 已经可公开访问的历史作品不触发新作提醒。
INSERT INTO work_publications(home_id,work_id)
SELECT w.tenant_id,w.id FROM works w JOIN home_settings h ON h.tenant_id=w.tenant_id
WHERE h.published=1 AND w.published=1 AND w.access_password_hash IS NULL;

CREATE FUNCTION notify_new_public_works(target_home TEXT, target_work TEXT) RETURNS VOID LANGUAGE sql AS $$
 WITH first_publications AS (
   INSERT INTO work_publications(home_id,work_id)
   SELECT w.tenant_id,w.id FROM works w
   JOIN home_settings h ON h.tenant_id=w.tenant_id
   JOIN tenants t ON t.id=w.tenant_id
   WHERE w.tenant_id=target_home AND (target_work IS NULL OR w.id=target_work)
     AND h.published=1 AND t.status='active' AND w.published=1 AND w.access_password_hash IS NULL
   ON CONFLICT DO NOTHING RETURNING home_id,work_id
 ), stamp AS (
   SELECT FLOOR(EXTRACT(EPOCH FROM statement_timestamp()))::BIGINT AS value
 )
 INSERT INTO notifications(tenant_id,event_key,kind,title,content,path,payload,created_at,visible_at)
 SELECT f.follower_id,'followed-work:'||p.home_id||':'||p.work_id,'followed-work',
   COALESCE(NULLIF(h.profile->>'name',''),'你关注的创作者')||'发布了新作品',w.name,
   '/packages/works/detail?id='||p.work_id||'&home='||p.home_id,
   jsonb_build_object('homeId',p.home_id,'workId',p.work_id),stamp.value,stamp.value
 FROM first_publications p
 JOIN works w ON w.tenant_id=p.home_id AND w.id=p.work_id
 JOIN home_settings h ON h.tenant_id=p.home_id
 JOIN home_follows f ON f.home_id=p.home_id
 JOIN tenants follower ON follower.id=f.follower_id AND follower.status='active'
 CROSS JOIN stamp
 WHERE NOT EXISTS (SELECT 1 FROM visitor_blocks b WHERE b.tenant_id=p.home_id AND b.actor_id=f.follower_id)
 ON CONFLICT(tenant_id,event_key) DO NOTHING;
$$;

CREATE FUNCTION work_became_public() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.published=1 AND NEW.access_password_hash IS NULL THEN
    IF TG_OP='INSERT' OR OLD.published<>1 OR OLD.access_password_hash IS NOT NULL THEN
      PERFORM notify_new_public_works(NEW.tenant_id,NEW.id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER work_became_public AFTER INSERT OR UPDATE OF published,access_password_hash ON works
  FOR EACH ROW EXECUTE FUNCTION work_became_public();

CREATE FUNCTION home_became_public() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  PERFORM notify_new_public_works(NEW.tenant_id,NULL);
  RETURN NEW;
END;
$$;
CREATE TRIGGER home_became_public AFTER UPDATE OF published ON home_settings
  FOR EACH ROW WHEN (OLD.published<>1 AND NEW.published=1) EXECUTE FUNCTION home_became_public();
