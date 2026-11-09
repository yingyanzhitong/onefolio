import {APP_NAME} from "../../src/config/brand";
import {now, requireValue, type Env, type Tenant} from "./types";

interface NotificationRow {
  id: number;
  title: string;
  content: string;
  destination: string;
  created_at: number;
  read_at: number;
}

// 从已落库的业务事件补发，唯一键使重试、并发读取与历史数据补齐保持幂等。
async function syncNotifications(env: Env, tenant: Tenant) {
  const stamp = now();
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO account_notifications(tenant_id,event_key,title,content,destination,created_at)
      VALUES(?,'welcome',?,?,'',?)`)
      .bind(tenant.id, `欢迎使用${APP_NAME}`, "这里会展示系统消息、邀请会员奖励和扩容开通通知。点击消息可标记已读。", stamp),
    env.DB.prepare(`INSERT OR IGNORE INTO account_notifications(tenant_id,event_key,title,content,destination,created_at)
      SELECT tenant_id,'reward:'||id,'会员奖励已到账','获得'||days||'天会员奖励，可前往推荐好友页面查看奖励记录。','referrals',?
      FROM referral_rewards WHERE tenant_id=? AND applied_at>0`)
      .bind(stamp, tenant.id),
    env.DB.prepare(`INSERT OR IGNORE INTO account_notifications(tenant_id,event_key,title,content,destination,created_at)
      SELECT tenant_id,'storage:'||id,'存储空间扩容已开通','已增加'||additional_gib||'G存储空间，可前往存储空间页面查看当前容量。','storage',?
      FROM storage_expansion_requests WHERE tenant_id=? AND status='applied'`)
      .bind(stamp, tenant.id),
  ]);
}

function summaryStatement(env: Env, tenantId: string) {
  return env.DB.prepare(`SELECT COALESCE(SUM(read_at=0),0) unreadCount,COALESCE(MAX(id),0) throughId
    FROM account_notifications WHERE tenant_id=?`).bind(tenantId);
}

export async function notificationSummary(env: Env, tenant: Tenant) {
  await syncNotifications(env, tenant);
  return (await summaryStatement(env, tenant.id).first())!;
}

export async function notificationList(env: Env, tenant: Tenant, url: URL) {
  const before = Number(url.searchParams.get("before") || 0);
  requireValue(Number.isSafeInteger(before) && before >= 0, "通知分页参数无效");
  await syncNotifications(env, tenant);
  const results = await env.DB.batch([
    env.DB.prepare(`SELECT id,title,content,destination,created_at,read_at FROM account_notifications
      WHERE tenant_id=? AND (?=0 OR id<?) ORDER BY id DESC LIMIT 21`).bind(tenant.id, before, before),
    summaryStatement(env, tenant.id),
  ]);
  const rows = results[0].results as unknown as NotificationRow[];
  const items = rows.slice(0, 20).map(row => ({id: row.id, title: row.title, content: row.content,
    destination: row.destination, createdAt: row.created_at, readAt: row.read_at}));
  return {...results[1].results[0], items, nextBefore: rows.length > 20 ? items[items.length - 1].id : 0};
}

export async function readNotifications(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  const keys = Object.keys(input);
  requireValue(keys.length === 1 && ["id", "throughId"].includes(keys[0]), "已读通知字段无效");
  const id = Number(input[keys[0]]);
  requireValue(typeof input[keys[0]] === "number" && Number.isSafeInteger(id) && id > 0, "通知编号无效");
  const condition = keys[0] === "id" ? "id=?" : "id<=?";
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE account_notifications SET read_at=? WHERE tenant_id=? AND read_at=0 AND ${condition}`)
      .bind(now(), tenant.id, id),
    summaryStatement(env, tenant.id),
  ]);
  return results[1].results[0];
}
