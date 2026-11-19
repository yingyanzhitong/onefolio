import {APP_NAME} from "../../src/config/brand";
import {now, requireValue, type Env, type Tenant} from "./types";

interface NotificationRow {
  id: number;
  title: string;
  content: string;
  destination: string;
  path: string;
  created_at: number;
  read_at: number;
}

// 从已落库的业务事件补发，唯一键使重试、并发读取与历史数据补齐保持幂等。
async function syncNotifications(env: Env, tenant: Tenant) {
  const stamp = now();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO notifications(tenant_id,event_key,kind,title,content,destination,created_at,visible_at)
      VALUES(?,'welcome','system',?,?,'',?,?) ON CONFLICT(tenant_id,event_key) DO NOTHING`)
      .bind(tenant.id, `欢迎使用${APP_NAME}`, "这里会展示系统消息、邀请会员奖励和扩容开通通知。点击消息可标记已读。", stamp, stamp),
    env.DB.prepare(`INSERT INTO notifications(tenant_id,event_key,kind,title,content,destination,created_at,visible_at)
      SELECT tenant_id,'reward:'||id,'reward','会员奖励已到账','获得'||days||'天会员奖励，可前往推荐好友页面查看奖励记录。','referrals',?,?
      FROM referral_rewards WHERE tenant_id=? AND applied_at>0 ON CONFLICT(tenant_id,event_key) DO NOTHING`)
      .bind(stamp, stamp, tenant.id),
    env.DB.prepare(`INSERT INTO notifications(tenant_id,event_key,kind,title,content,destination,created_at,visible_at)
      SELECT tenant_id,'storage:'||id,'storage','存储空间扩容已开通','已增加'||additional_gib||'G存储空间，可前往存储空间页面查看当前容量。','storage',?,?
      FROM storage_expansion_requests WHERE tenant_id=? AND status='applied' ON CONFLICT(tenant_id,event_key) DO NOTHING`)
      .bind(stamp, stamp, tenant.id),
  ]);
}

// 作品下架、加密或主页禁止访问后，通知也停止展示。
const notificationVisible = `(n.kind<>'followed-work' OR EXISTS (
  SELECT 1 FROM works w JOIN tenants t ON t.id=w.tenant_id AND t.status='active'
    JOIN home_settings h ON h.tenant_id=w.tenant_id AND h.published=1
  WHERE w.tenant_id=n.payload->>'homeId' AND w.id=n.payload->>'workId'
    AND w.published=1 AND w.access_password_hash IS NULL
    AND NOT EXISTS (SELECT 1 FROM visitor_blocks b WHERE b.tenant_id=w.tenant_id AND b.actor_id=n.tenant_id)
))`;

const visibleFor = (tenant: Tenant) => tenant.actor_id && tenant.actor_id !== tenant.id
  ? "n.kind<>'followed-work'" : notificationVisible;

function summaryStatement(env: Env, tenant: Tenant) {
  return env.DB.prepare(`SELECT COUNT(*) FILTER (WHERE read_at=0) "unreadCount",COALESCE(MAX(id),0) "throughId"
    FROM notifications n WHERE tenant_id=? AND visible_at<=? AND ${visibleFor(tenant)}`).bind(tenant.id,now());
}

export async function notificationSummary(env: Env, tenant: Tenant) {
  await syncNotifications(env, tenant);
  return (await summaryStatement(env, tenant).first())!;
}

export async function notificationList(env: Env, tenant: Tenant, url: URL) {
  const before = Number(url.searchParams.get("before") || 0);
  requireValue(Number.isSafeInteger(before) && before >= 0, "通知分页参数无效");
  await syncNotifications(env, tenant);
  const results = await env.DB.batch([
    env.DB.prepare(`SELECT id,title,content,destination,path,created_at,read_at FROM notifications n
      WHERE tenant_id=? AND visible_at<=? AND ${visibleFor(tenant)} AND (?=0 OR id<?) ORDER BY id DESC LIMIT 21`).bind(tenant.id, now(), before, before),
    summaryStatement(env, tenant),
  ]);
  const rows = results[0].results as unknown as NotificationRow[];
  const items = rows.slice(0, 20).map(row => ({id: row.id, title: row.title, content: row.content,
    destination: row.destination, path: row.path, createdAt: row.created_at, readAt: row.read_at}));
  return {...results[1].results[0], items, nextBefore: rows.length > 20 ? items[items.length - 1].id : 0};
}

export async function readNotifications(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  const keys = Object.keys(input);
  requireValue(keys.length === 1 && ["id", "throughId"].includes(keys[0]), "已读通知字段无效");
  const id = Number(input[keys[0]]);
  requireValue(typeof input[keys[0]] === "number" && Number.isSafeInteger(id) && id > 0, "通知编号无效");
  const condition = keys[0] === "id" ? "id=?" : "id<=?";
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE notifications n SET read_at=? WHERE tenant_id=? AND read_at=0 AND visible_at<=? AND ${visibleFor(tenant)} AND ${condition}`)
      .bind(now(), tenant.id, now(), id),
    summaryStatement(env, tenant),
  ]);
  return results[1].results[0];
}
