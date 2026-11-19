import type {PostgresDatabase} from "./postgres";
import {ApiError, requireValue, type Env} from "./types";
import {requireVisitorAccess} from "./visitor-settings";

const allowedFollow = `NOT EXISTS (
  SELECT 1 FROM visitor_blocks b WHERE b.tenant_id=f.home_id AND b.actor_id=f.follower_id
)`;

export async function followSummary(env: Env, id: string) {
  const result = await env.DB.query(`SELECT
    (SELECT COUNT(*) FROM home_follows f JOIN tenants t ON t.id=f.home_id AND t.status='active'
      WHERE f.follower_id=$1 AND ${allowedFollow}) "followingCount",
    (SELECT COUNT(*) FROM home_follows f JOIN tenants t ON t.id=f.follower_id AND t.status='active'
      WHERE f.home_id=$1 AND ${allowedFollow}) "followerCount"`, [id]);
  return result.results[0];
}

export async function followList(env: Env, id: string, url: URL) {
  const kind = url.searchParams.get("kind");
  const before = Number(url.searchParams.get("before") || 0);
  requireValue(kind === "following" || kind === "followers", "关注列表类型无效");
  requireValue(Number.isSafeInteger(before) && before >= 0, "关注列表分页参数无效");
  const [owner, contact] = kind === "following" ? ["follower_id", "home_id"] : ["home_id", "follower_id"];
  const {results} = await env.DB.query<{cursor: number; id: string; name: string; avatarUrl: string; canVisit: boolean}>(`
    SELECT f.id cursor,t.id,COALESCE(NULLIF(h.profile->>'name',''),'访客') name,
      COALESCE(h.profile->>'logo','') "avatarUrl",
      (h.published=1 AND NOT EXISTS (SELECT 1 FROM visitor_blocks b WHERE b.tenant_id=t.id AND b.actor_id=$1)) "canVisit"
    FROM home_follows f JOIN tenants t ON t.id=f.${contact} AND t.status='active'
      JOIN home_settings h ON h.tenant_id=t.id
    WHERE f.${owner}=$1 AND ($2::bigint=0 OR f.id<$2) AND ${allowedFollow}
    ORDER BY f.id DESC LIMIT 21`, [id, before]);
  const page = results.slice(0, 20);
  return {items: page.map(({id, name, avatarUrl, canVisit}) => ({id, name, avatarUrl, canVisit})),
    nextBefore: results.length > 20 ? page[19].cursor : 0};
}

async function requireFollowHome(env: Env, db: PostgresDatabase, actor: string, home: string, lock = false) {
  requireValue(actor !== home, "不能关注自己的主页");
  await requireVisitorAccess({...env, DB: db}, home, actor);
  const visible = await db.query(`SELECT 1 FROM home_settings h JOIN tenants t ON t.id=h.tenant_id
    WHERE h.tenant_id=$1 AND h.published=1 AND t.status='active'${lock ? " FOR SHARE OF h" : ""}`, [home]);
  if (!visible.results.length) throw new ApiError(404, "NOT_FOUND", "主页不存在或尚未发布");
}

export async function followState(env: Env, actor: string, home: string) {
  if (actor === home) return {following: false, canFollow: false};
  await requireFollowHome(env, env.DB, actor, home);
  return {following: Boolean(await env.DB.prepare("SELECT 1 FROM home_follows WHERE follower_id=? AND home_id=?").bind(actor, home).first())};
}

export async function changeFollow(env: Env, actor: string, home: string, input: Record<string, unknown>) {
  const {following} = input;
  requireValue(Object.keys(input).length === 1 && typeof following === "boolean", "请提供关注状态");
  requireValue(actor !== home, "不能关注自己的主页");
  if (!following) {
    await env.DB.prepare("DELETE FROM home_follows WHERE follower_id=? AND home_id=?").bind(actor, home).run();
    return {following};
  }
  await env.DB.transaction(async db => {
    // 与作品发布串行，确保在公开发布前完成的关注能收到通知。
    await requireFollowHome(env, db, actor, home, true);
    await db.prepare("INSERT INTO home_follows(follower_id,home_id) VALUES(?,?) ON CONFLICT DO NOTHING").bind(actor, home).run();
  });
  return {following};
}
