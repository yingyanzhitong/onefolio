import {bookingEnabled} from "./bookings";
import {publicScheduleEnabled} from "./schedule";
import {loadPortfolio} from "./portfolio-store";
import {reminderStatements, reminderTime} from "./reminder-events";
import { randomToken } from "./crypto";
import { servicePackages } from "../../src/domain/services";
import { ApiError, requireValue, type Env, type HomePage, type Tenant } from "./types";
import {watermarkedHome} from "./watermark";
import {hasActiveMembership, membershipHome} from "./membership";
import {visitorWork} from "./work-password";
import {requireVisitorAccess} from "./visitor-settings";

export async function publishedHome(env: Env, id: string, actorId?: string, cards = false): Promise<HomePage> {
  await requireVisitorAccess(env, id, actorId);
  const account=(await env.DB.query<Tenant & {status:string;published:number}>(`SELECT t.*,h.published FROM tenants t JOIN home_settings h ON h.tenant_id=t.id WHERE t.id=$1`,[id])).results[0];
  if(!account || !account.published || account.status!=='active') throw new ApiError(404,"NOT_FOUND","主页不存在或尚未发布");
  const cacheKey=`public-home:${id}:${account.version}:${cards?'cards':'full'}`;
  const cached=cards?await env.CACHE.get<HomePage>('page',cacheKey):null;
  let row:Tenant | null;
  if(cached) row={...account,home_json:JSON.stringify(cached)};
  else {
    row=await env.DB.readReplica(db=>loadPortfolio(db,id,cards));
    if(row && row.version!==account.version) row=await loadPortfolio(env.DB,id,cards);
  }
  if (!row || !row.published || row.status !== "active") throw new ApiError(404, "NOT_FOUND", "主页不存在或尚未发布");
  if(cards && !cached && row.version===account.version) {
    const safe=JSON.parse(row.home_json) as HomePage;
    safe.works=safe.works.filter(work=>work.published!==false).map(visitorWork);
    await env.CACHE.put('page',cacheKey,safe,60);
  }
  const home = watermarkedHome(membershipHome(row));
  return {...home, works: home.works.filter(item => item.published !== false).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))).map(work=>work.locked?work:visitorWork(work)), services: servicePackages(home).filter(item => item.published !== false),
    menus: home.menus?.filter(menu => menu.enabled !== false), visitorAnalyticsEnabled: true,
    workListMemberActive: hasActiveMembership(row), scheduleVisible: await publicScheduleEnabled(env, id), bookingEnabled: await bookingEnabled(env,id)};
}

export async function changeLike(env: Env, actor: string, homeId: string, kind: "work" | "service", id: string, data: Record<string, unknown>) {
  requireValue(Object.keys(data).length === 1 && typeof data.liked === "boolean", "请提供喜欢状态");
  const home = await publishedHome(env, homeId, actor);
  const resources = kind === "work" ? home.works : home.services;
  if (!resources.some(item => item.id === id))
    throw new ApiError(404, "RESOURCE_NOT_FOUND", "内容不存在或已下架");
  await env.DB.batch([env.DB.prepare(`INSERT INTO resource_likes(actor_id,home_id,kind,resource_id,liked,liked_at)
    VALUES(?,?,?,?,?,?) ON CONFLICT(actor_id,home_id,kind,resource_id) DO UPDATE SET
    liked=excluded.liked, liked_at=CASE WHEN resource_likes.liked=0 AND excluded.liked=1 THEN excluded.liked_at ELSE resource_likes.liked_at END`)
    .bind(actor, homeId, kind, id, Number(data.liked), Date.now()),
    ...(data.liked && actor !== homeId ? reminderStatements(env, homeId, "like", `like:${actor}:${kind}:${id}:${Math.floor((Date.now()/1000 + 28800)/86400)}`, {title: "有访客点赞", subject: resources.find(item => item.id === id)!.name, detail: "有访客点赞了你的" + (kind === "work" ? "作品" : "套餐"), status: "新点赞", time: reminderTime(), page: "/packages/visitor/likes"}) : []),
  ]);
  return {liked: data.liked};
}

export async function likesList(env: Env, actor: string, homeId: string, url: URL) {
  const home = await publishedHome(env, homeId, actor);
  const kind = url.searchParams.get("kind") || "work";
  const page = Number(url.searchParams.get("page") || 1);
  requireValue(kind === "work" || kind === "service", "喜欢类型无效");
  requireValue(Number.isSafeInteger(page) && page > 0, "页码无效");
  const rows = await env.DB.prepare(`SELECT resource_id FROM resource_likes
    WHERE actor_id=? AND home_id=? AND kind=? AND liked=1 ORDER BY liked_at DESC,resource_id DESC`)
    .bind(actor, homeId, kind).all<{resource_id: string}>();
  const resources = new Map((kind === "work" ? home.works : home.services).map(item => [item.id, item]));
  const visible = rows.results.flatMap(row => {
    const item = resources.get(row.resource_id);
    return item ? [{...item, liked: true}] : [];
  });
  return {homeId, kind, items: visible.slice((page - 1) * 10, page * 10), total: visible.length};
}

export async function likeStates(env: Env, actor: string, homeId: string) {
  const home = await publishedHome(env, homeId, actor);
  const rows = await env.DB.prepare("SELECT kind,resource_id FROM resource_likes WHERE actor_id=? AND home_id=? AND liked=1")
    .bind(actor, homeId).all<{kind: "work" | "service"; resource_id: string}>();
  const works = new Set(home.works.map(item => item.id));
  const services = new Set(home.services.map(item => item.id));
  return {homeId, works: rows.results.filter(row => row.kind === "work" && works.has(row.resource_id)).map(row => row.resource_id),
    services: rows.results.filter(row => row.kind === "service" && services.has(row.resource_id)).map(row => row.resource_id)};
}

export async function prepareLikesShare(env: Env, actor: string, homeId: string) {
  await publishedHome(env, homeId, actor);
  await env.DB.prepare("INSERT INTO likes_shares(actor_id,home_id,share_key) VALUES(?,?,?) ON CONFLICT(actor_id,home_id) DO NOTHING")
    .bind(actor, homeId, randomToken()).run();
  const row = await env.DB.prepare("SELECT share_key FROM likes_shares WHERE actor_id=? AND home_id=?")
    .bind(actor, homeId).first<{share_key: string}>();
  return {shareKey: row!.share_key};
}

export async function sharedLikes(env: Env, homeId: string, shareKey: string, url: URL) {
  const row = await env.DB.prepare("SELECT actor_id FROM likes_shares WHERE home_id=? AND share_key=?")
    .bind(homeId, shareKey).first<{actor_id: string}>();
  if (!row) throw new ApiError(404, "NOT_FOUND", "分享不存在");
  return likesList(env, row.actor_id, homeId, url);
}
