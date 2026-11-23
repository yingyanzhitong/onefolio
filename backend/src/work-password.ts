import {loadWork} from "./portfolio-store";
import {hashPassword, verifyPassword} from "./password";
import {sha} from "./crypto";
import {ApiError, now, requireValue, type Env, type HomePage} from "./types";
import type {Work} from "../../src/types/home";
import {requireVisitorAccess} from "./visitor-settings";

type StoredWork = Work & {accessPasswordHash?: string};
export function ownerWork(work: StoredWork): Work {
  const {accessPasswordHash, ...visible} = work;
  return {...visible, accessPasswordEnabled: Boolean(accessPasswordHash || visible.accessPasswordEnabled)};
}
export function ownerHome(home: HomePage): HomePage {return {...home, works: home.works.map(ownerWork)};}
export function visitorWork(work: StoredWork): Work {
  const visible = ownerWork(work);
  if (!work.accessPasswordHash) return visible;
  return {...visible, locked: true, cover: "", cutCover: "", headerImage: undefined, images: [], videoUrl: undefined, description: "",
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
  return env.DB.transaction(async db=>{
    await requireVisitorAccess({...env,DB:db},homeId,actorId);
    const entry=await loadWork(db,homeId,workId,true);
    if(!entry) throw new ApiError(404,"WORK_NOT_FOUND","作品不存在或已隐藏");
    const work=entry.work as StoredWork;
    const access=await db.prepare("SELECT credential_hash,access_version FROM work_access WHERE actor_id=? AND home_id=? AND work_id=?")
      .bind(actorId,homeId,workId).first<{credential_hash:string;access_version:number}>();
    if(work.accessPasswordHash && (access?.credential_hash!==work.accessPasswordHash || access?.access_version!==entry.accessVersion)) return {granted:false};
    return {granted:true,work:{...ownerWork(work),locked:false}};
  },{readOnly:true,repeatableRead:true});
}
export async function unlockWork(request: Request, env: Env, homeId: string, workId: string, input: Record<string,unknown>, actorId?: string) {
  await requireVisitorAccess(env,homeId,actorId);
  requireValue(Object.keys(input).length===1 && typeof input.password==='string' && /^[A-Za-z0-9]{1,6}$/.test(input.password),"请输入1至6位访问密码");
  const entry=await loadWork(env.DB,homeId,workId,true);
  if(!entry) throw new ApiError(404,"WORK_NOT_FOUND","作品不存在或已隐藏");
  const work=entry.work as StoredWork;
  const key="work-unlock:"+await sha(`${request.headers.get("x-client-ip") || "local"}:${homeId}:${workId}`);
  if((await env.STATE.rateLimit([key],300))[0]>8) throw new ApiError(429,"WORK_PASSWORD_RATE_LIMITED","尝试次数较多，请稍后再试");
  if(work.accessPasswordHash && !verifyPassword(input.password,work.accessPasswordHash)) throw new ApiError(401,"INVALID_WORK_PASSWORD","访问密码不正确");
  return env.DB.transaction(async db=>{
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR SHARE",[homeId]);
    await db.query("SELECT tenant_id FROM home_settings WHERE tenant_id=$1 FOR SHARE",[homeId]);
    await requireVisitorAccess({...env,DB:db},homeId,actorId);
    const current=await loadWork(db,homeId,workId,true);
    const stored=current?.work as StoredWork | undefined;
    if(!current || !stored || stored.accessPasswordHash!==work.accessPasswordHash || current.accessVersion!==entry.accessVersion)
      throw new ApiError(409,"WORK_ACCESS_CHANGED","作品访问权限已变化，请重试");
    if(actorId && stored.accessPasswordHash) await db.prepare(`INSERT INTO work_access(actor_id,home_id,work_id,credential_hash,access_version,granted_at)
      VALUES(?,?,?,?,?,?) ON CONFLICT(actor_id,home_id,work_id) DO UPDATE SET credential_hash=excluded.credential_hash,
        access_version=excluded.access_version,granted_at=excluded.granted_at`)
      .bind(actorId,homeId,workId,stored.accessPasswordHash,current.accessVersion,now()).run();
    return {work:{...ownerWork(stored),locked:false}};
  });
}
