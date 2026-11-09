import {hashPassword, verifyPassword} from "./password";
import {sha} from "./crypto";
import {ApiError, now, requireValue, type Env, type HomePage} from "./types";
import type {Work} from "../../src/types/home";
import {requireVisitorAccess} from "./visitor-settings";

type StoredWork = Work & {accessPasswordHash?: string};
export function ownerWork(work: StoredWork): Work {
  const {accessPasswordHash, ...visible} = work;
  return {...visible, accessPasswordEnabled: Boolean(accessPasswordHash)};
}
export function ownerHome(home: HomePage): HomePage {return {...home, works: home.works.map(ownerWork)};}
export function visitorWork(work: StoredWork): Work {
  const visible = ownerWork(work);
  if (!work.accessPasswordHash) return visible;
  return {...visible, locked: true, cover: "", cutCover: "", images: [], videoUrl: undefined, description: "",
    ...(visible.detail ? {detail: {...visible.detail, media: [], videoCover: ""}} : {})};
}
export function setWorkPassword(home: HomePage, work: StoredWork, input: unknown) {
  if (input === undefined) return;
  if (input === null) {delete work.accessPasswordHash; return;}
  requireValue(typeof input === "string" && /^[A-Za-z0-9]{1,6}$/.test(input), "访问密码限1至6位字母或数字");
  work.accessPasswordHash = hashPassword(input as string);
  home.covers = home.covers.filter(url => !work.images.includes(url));
  if (work.videoUrl && home.videoUrl === work.videoUrl) {home.videoUrl = ""; home.videoPoster = "";}
  if (work.videoUrl && home.coverVideo === work.videoUrl) home.coverVideo = "";
  if (home.shareCover && work.images.includes(home.shareCover)) home.shareCover = "";
}
export async function rememberedWorkAccess(env: Env, actorId: string, homeId: string, workId: string) {
  await requireVisitorAccess(env, homeId, actorId);
  const row = await env.DB.prepare(`SELECT t.home_json,a.credential_hash FROM tenants t
    LEFT JOIN work_access a ON a.home_id=t.id AND a.actor_id=? AND a.work_id=?
    WHERE t.id=? AND t.published=1`).bind(actorId, workId, homeId)
    .first<{home_json: string; credential_hash: string | null}>();
  const work = row && (JSON.parse(row.home_json) as HomePage).works.find(item => item.id === workId) as StoredWork | undefined;
  if (!work || work.published === false) throw new ApiError(404, "WORK_NOT_FOUND", "作品不存在或已隐藏");
  if (work.accessPasswordHash && row!.credential_hash !== work.accessPasswordHash) return {granted: false};
  return {granted: true, work: {...ownerWork(work), locked: false}};
}
export async function unlockWork(request: Request, env: Env, homeId: string, workId: string, input: Record<string, unknown>, actorId?: string) {
  await requireVisitorAccess(env, homeId, actorId);
  requireValue(Object.keys(input).length === 1 && typeof input.password === "string" && /^[A-Za-z0-9]{1,6}$/.test(input.password), "请输入1至6位访问密码");
  const tenant = await env.DB.prepare("SELECT home_json FROM tenants WHERE id=? AND published=1").bind(homeId).first<{home_json: string}>();
  const work = tenant && (JSON.parse(tenant.home_json) as HomePage).works.find(item => item.id === workId) as StoredWork | undefined;
  if (!work || work.published === false) throw new ApiError(404, "WORK_NOT_FOUND", "作品不存在或已隐藏");
  const key = "work-unlock:" + await sha(`${request.headers.get("cf-connecting-ip") || "local"}:${homeId}:${workId}`);
  const counter = await env.DB.prepare("INSERT INTO auth_attempts(key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start>excluded.window_start-300 THEN attempts+1 ELSE 1 END,window_start=CASE WHEN window_start>excluded.window_start-300 THEN window_start ELSE excluded.window_start END RETURNING attempts")
    .bind(key, now()).first<{attempts: number}>();
  if (Number(counter?.attempts) > 8) throw new ApiError(429, "WORK_PASSWORD_RATE_LIMITED", "尝试次数较多，请稍后再试");
  if (work.accessPasswordHash && !verifyPassword(input.password as string, work.accessPasswordHash)) throw new ApiError(401, "INVALID_WORK_PASSWORD", "访问密码不正确");
  if (actorId && work.accessPasswordHash) {
    // 只记录本次已校验的密码版本；校验后并发隐藏、删除或改密时不授予旧权限。
    const granted = await env.DB.prepare(`INSERT INTO work_access(actor_id,home_id,work_id,credential_hash,granted_at)
      SELECT ?,?,?,?,? WHERE EXISTS (
        SELECT 1 FROM tenants t,json_each(t.home_json,'$.works') w
        WHERE t.id=? AND t.published=1 AND json_extract(w.value,'$.id')=?
          AND json_extract(w.value,'$.accessPasswordHash')=? AND COALESCE(json_extract(w.value,'$.published'),1)=1
      ) ON CONFLICT(actor_id,home_id,work_id) DO UPDATE SET credential_hash=excluded.credential_hash,granted_at=excluded.granted_at
      RETURNING work_id`).bind(actorId, homeId, workId, work.accessPasswordHash, now(), homeId, workId, work.accessPasswordHash)
      .first<{work_id: string}>();
    if (!granted) throw new ApiError(409, "WORK_ACCESS_CHANGED", "作品访问权限已变化，请重试");
  }
  return {work: {...ownerWork(work), locked: false}};
}
