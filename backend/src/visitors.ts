import {reminderStatements, reminderTime} from "./reminder-events";
import { sha } from "./crypto";
import { ApiError, now, requireValue, text, type Env, type Tenant } from "./types";

export async function recordVisit(env: Env, homeId: string, input: Record<string, unknown>, actorId?: string) {
  requireValue(Object.keys(input).every(key => ["visitorId", "requestKey"].includes(key)), "包含不支持的访问字段");
  const visitorId = text(input.visitorId, "访客标识", 64);
  requireValue(/^[a-f0-9]{64}$/.test(visitorId), "访客标识格式不正确");
  const requestKey = text(input.requestKey, "访问标识", 100);
  requireValue(/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey), "访问标识格式不正确");
  const published = await env.DB.prepare("SELECT t.id FROM tenants t JOIN home_settings h ON h.tenant_id=t.id WHERE t.id=? AND t.status='active' AND h.published=1").bind(homeId).first();
  if (!published) throw new ApiError(404, "NOT_FOUND", "主页不存在或尚未发布");
  if (actorId === homeId) return {accepted: true, duplicate: true};
  const visitorHash = await sha(actorId ? `${homeId}:account:${actorId}` : `${homeId}:${visitorId}`), time = now();
  const results = await env.DB.batch([
    env.DB.prepare("INSERT INTO visitors(tenant_id,visitor_hash,first_seen) VALUES(?,?,?) ON CONFLICT DO NOTHING").bind(homeId, visitorHash, time),
    env.DB.prepare("INSERT INTO visitor_events(tenant_id,visitor_hash,request_key,happened_at) VALUES(?,?,?,?) ON CONFLICT DO NOTHING").bind(homeId, visitorHash, requestKey, time),
    ...reminderStatements(env, homeId, "visitor", `visitor:${visitorHash}:${Math.floor((time + 28800) / 86400)}`, {title: "有访客浏览主页", subject: "主页访问", detail: "有访客浏览了你的主页，点击查看访客数据。", status: "新访问", time: reminderTime(time), page: "/pages/visitors/index"}),
    ...(actorId ? [env.DB.prepare("INSERT INTO visitor_accounts(tenant_id,visitor_hash,actor_id) VALUES(?,?,?) ON CONFLICT DO NOTHING").bind(homeId, visitorHash, actorId)] : []),
  ]);
  return {accepted: true, duplicate: results[1].meta.changes === 0};
}

export async function visitorReport(env: Env, tenant: Tenant, url: URL) {
  const page = Number(url.searchParams.get("page") || 1), pageSize = Number(url.searchParams.get("pageSize") || 10);
  requireValue(Number.isSafeInteger(page) && page >= 1 && page <= 10000 && Number.isSafeInteger(pageSize) && pageSize >= 1 && pageSize <= 50, "分页参数不正确");
  const today = Math.floor((now() + 8 * 3600) / 86400) * 86400 - 8 * 3600;
  const [summary, people, events] = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(*) "totalVisits",
      COUNT(*) FILTER (WHERE happened_at>=?) "todayVisits",
      COUNT(*) FILTER (WHERE happened_at>=? AND happened_at<?) "yesterdayVisits",
      COUNT(DISTINCT CASE WHEN happened_at>=? THEN visitor_hash END) "todaySeeVisitor"
      FROM visitor_events WHERE tenant_id=?`).bind(today, today - 86400, today, today, tenant.id),
    env.DB.prepare(`SELECT COUNT(*) "visitorTotal", COUNT(*) FILTER (WHERE first_seen>=?) "todayNewVisitor"
      FROM visitors WHERE tenant_id=?`).bind(today, tenant.id),
    env.DB.prepare(`SELECT e.id,e.visitor_hash,e.happened_at,a.actor_id,b.actor_id blocked_actor,h.profile::text home_json,
      (SELECT COUNT(*) FROM visitor_events p WHERE p.tenant_id=e.tenant_id AND p.visitor_hash=e.visitor_hash) visitor_total
      FROM visitor_events e LEFT JOIN visitor_accounts a ON a.tenant_id=e.tenant_id AND a.visitor_hash=e.visitor_hash
      LEFT JOIN visitor_blocks b ON b.tenant_id=e.tenant_id AND b.actor_id=a.actor_id
      LEFT JOIN home_settings h ON h.tenant_id=a.actor_id
      WHERE e.tenant_id=? ORDER BY e.happened_at DESC,e.id DESC LIMIT ? OFFSET ?`).bind(tenant.id, pageSize, (page - 1) * pageSize),
  ]);
  const totals = summary.results[0] as Record<string, number>, visitors = people.results[0] as Record<string, number>;
  const groups: {dateTime: string; visitorRecordInfos: unknown[]}[] = [];
  for (const raw of events.results) {
    const row = raw as {id: number; visitor_hash: string; happened_at: number; visitor_total: number; actor_id: string | null; blocked_actor: string | null; home_json: string | null};
    const profile = row.home_json ? JSON.parse(row.home_json) : null;
    const local = new Date((row.happened_at + 8 * 3600) * 1000).toISOString();
    const date = local.slice(0, 10);
    if (groups[groups.length - 1]?.dateTime !== date) groups.push({dateTime: date, visitorRecordInfos: []});
    groups[groups.length - 1].visitorRecordInfos.push({id: String(row.id), visitorId: row.visitor_hash, type: 0, visitOrShareTypeName: "主页", visitorSource: 0, visitTime2: local.slice(11, 16), visitorVo: {nickName: profile?.name || "匿名访客", phone: "", avatarUrl: profile?.logo || "", total: row.visitor_total, blockable: Boolean(row.actor_id), isBlack: Boolean(row.blocked_actor)}});
  }
  return {
    scope: "home-views", isMember: true,
    totalVisits: totals.totalVisits, todayVisits: totals.todayVisits,
    addVisits: totals.todayVisits - totals.yesterdayVisits,
    todaySeeVisitor: totals.todaySeeVisitor,
    visitorTotal: visitors.visitorTotal, todayNewVisitor: visitors.todayNewVisitor,
    visitorRecordResultVo: {timeGroupVisitorRecordVos: groups},
    hasMore: page * pageSize < totals.totalVisits,
  };
}
