CREATE FUNCTION membership_changed_event() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE stamp BIGINT := EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT;
BEGIN
  IF (NEW.plan,NEW.member_status,NEW.membership_expires_at) IS DISTINCT FROM
     (OLD.plan,OLD.member_status,OLD.membership_expires_at)
     AND NEW.status='active' AND NEW.member_status NOT IN (0,5) AND NEW.membership_expires_at>stamp THEN
    INSERT INTO notifications(tenant_id,event_key,kind,title,content,path,payload,created_at,visible_at,due_at,expires_at,wechat_state)
      VALUES(NEW.id,'membership:'||NEW.plan||':'||NEW.member_status||':'||NEW.membership_expires_at,'membership','会员权益已更新',
        '会员开通或续费权益已生效，可查看有效期。','/packages/membership/index',
        jsonb_build_object('title','会员权益已更新','subject','会员开通与续费','detail','会员开通或续费权益已生效，可查看有效期。',
          'status','已生效','time',to_char(to_timestamp(stamp) AT TIME ZONE 'Asia/Shanghai','YYYY-MM-DD HH24:MI'),'page','/packages/membership/index'),
        stamp,stamp,stamp,stamp+86400,'pending') ON CONFLICT(tenant_id,event_key) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER membership_changed_event AFTER UPDATE OF plan,member_status,membership_expires_at ON tenants
  FOR EACH ROW EXECUTE FUNCTION membership_changed_event();
