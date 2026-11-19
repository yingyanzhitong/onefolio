import {randomToken, sha} from "./crypto";
import {createSession} from "./auth-store";
import {loadPortfolio} from "./portfolio-store";
import {membershipHome} from "./membership";
import type {PostgresDatabase} from "./postgres";
import {ApiError, now, requireValue, text, type Env, type Tenant} from "./types";

type Permission = "full" | "limited";
interface Invitation {id: string; owner_id: string; permission: Permission; expires_at: number; revoked_at: number | null; accepted_by: string | null; accepted_at?: number | null;}
export function collaborationEligible(tenant: Tenant) {
  const home = membershipHome(tenant);
  const level = tenant.member_status ?? home.memberStatus ?? ({basic:1,advanced:2,professional:3,team:4}[tenant.plan]);
  const expiresAt = tenant.membership_expires_at ?? (home.membershipExpiresAt ? Date.parse(home.membershipExpiresAt)/1000 : null);
  return ["advanced", "professional", "team"].includes(tenant.plan) && [2,3,4].includes(level) && (!expiresAt || expiresAt>now());
}
const permission = (value: unknown): Permission => {requireValue(value === "full" || value === "limited", "请选择成员权限"); return value;};
const actorId = (tenant: Tenant) => tenant.actor_id || tenant.id;
function ownerOnly(tenant: Tenant) {
  if (actorId(tenant) !== tenant.id) throw new ApiError(403, "COLLABORATION_OWNER_REQUIRED", "只有主账号可以管理成员");
}
function eligible(tenant: Tenant) {
  if (!collaborationEligible(tenant)) throw new ApiError(403, "COLLABORATION_MEMBERSHIP_REQUIRED", "多人管理需要有效的高级版及以上会员");
}
export function personalWorkspaceRoute(path: string) {
  return path === "/v1/me/collaboration/workspaces" || path === "/v1/me/collaboration/switch"
    || /^\/v1\/me\/collaboration\/invitations\/[a-f0-9]{64}\/accept$/.test(path)
    || /^\/v1\/me\/follows\/home\/[a-zA-Z0-9_-]{1,80}$/.test(path)
    || !path.startsWith("/v1/me") && !path.startsWith("/v1/desktop/");
}
export async function workspaceTenant(db: PostgresDatabase, identity: {id: string; selected_workspace_id?: string | null; role?: "user" | "admin"}, path: string, works: boolean | "none") {
  const target = personalWorkspaceRoute(path) ? identity.id : identity.selected_workspace_id || identity.id;
  let role: "owner" | Permission = "owner";
  if (target !== identity.id) {
    const member = await db.prepare("SELECT permission FROM collaboration_members WHERE owner_id=? AND member_id=?").bind(target, identity.id).first<{permission: Permission}>();
    if (!member) throw new ApiError(403, "WORKSPACE_ACCESS_REVOKED", "协作权限已失效，请返回本人工作台");
    role = member.permission;
  }
  const tenant = await loadPortfolio(db, target, works);
  if (!tenant || tenant.status !== "active" || role !== "owner" && !collaborationEligible(tenant))
    throw new ApiError(403, "WORKSPACE_ACCESS_REVOKED", "协作工作台暂不可用，请返回本人工作台");
  if (role !== "owner") {
    if (/^\/v1\/me\/(account|collaboration|follows)(?:\/|$)/.test(path))
      throw new ApiError(403, "COLLABORATION_OWNER_REQUIRED", "此操作仅主账号可用");
    if (role === "limited" && path !== "/v1/me" && !/^\/v1\/me\/(works|categories|work-settings|work-display|watermark|services|service-settings|schedules|bookings|uploads)(?:\/|$)/.test(path))
      throw new ApiError(403, "COLLABORATION_PERMISSION_DENIED", "当前权限仅支持作品、套餐和档期管理");
  }
  return {...tenant, actor_id: identity.id, collaboration_role: role, role: identity.role || "user"} as Tenant;
}
export async function collaborationInfo(env: Env, tenant: Tenant) {
  ownerOnly(tenant);
  const members = await env.DB.query(`SELECT m.member_id id,m.permission,m.created_at "createdAt",h.profile->>'name' name,h.profile->>'logo' logo
    FROM collaboration_members m JOIN tenants t ON t.id=m.member_id JOIN home_settings h ON h.tenant_id=m.member_id
    WHERE m.owner_id=$1 AND t.status='active' ORDER BY m.created_at,m.member_id`, [tenant.id]);
  const invitations = await env.DB.query(`SELECT id,permission,created_at "createdAt",expires_at "expiresAt" FROM collaboration_invitations
    WHERE owner_id=$1 AND revoked_at IS NULL AND accepted_at IS NULL AND expires_at>$2 ORDER BY created_at DESC LIMIT 50`, [tenant.id, now()]);
  return {eligible: collaborationEligible(tenant), members: members.results, invitations: invitations.results};
}
export async function collaborationWorkspaces(env: Env, actor: Tenant) {
  const rows = await env.DB.query<{id: string; permission: Permission}>("SELECT owner_id id,permission FROM collaboration_members WHERE member_id=$1 ORDER BY created_at,owner_id", [actorId(actor)]);
  const items = [{id: actor.id, name: JSON.parse(actor.home_json).name, logo: JSON.parse(actor.home_json).logo, permission: "owner", available: true}];
  for (const row of rows.results) {
    const owner = await loadPortfolio(env.DB, row.id, "none");
    if (owner && owner.status === "active") {const home=JSON.parse(owner.home_json); items.push({id: owner.id, name: home.name, logo: home.logo, permission: row.permission, available: collaborationEligible(owner)});}
  }
  return {items};
}
async function scopedSession(db: PostgresDatabase, actor: string, owner: string, authVersion?: number) {
  const token = randomToken(), expiresAt = now() + 7 * 86400;
  await createSession(db, actor, await sha(token), expiresAt, {workspaceId: owner === actor ? undefined : owner, authVersion});
  return {token, expiresAt, homeId: owner, actorHomeId: actor};
}
export async function switchWorkspace(env: Env, actor: Tenant, input: Record<string, unknown>) {
  requireValue(Object.keys(input).every(key => key === "workspaceId"), "工作台参数无效");
  const target = text(input.workspaceId, "工作台编号", 80), id = actorId(actor);
  return env.DB.transaction(async db => {
    if (target !== id) {
      const member = await db.prepare("SELECT permission FROM collaboration_members WHERE owner_id=? AND member_id=?").bind(target,id).first();
      const owner = await loadPortfolio(db,target,"none");
      if (!member || !owner || owner.status !== "active") throw new ApiError(403,"WORKSPACE_ACCESS_REVOKED","你没有此工作台的管理权限");
      eligible(owner);
    }
    return scopedSession(db,id,target,actor.auth_version);
  });
}
export async function createCollaborationInvitation(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  ownerOnly(tenant); eligible(tenant);
  requireValue(Object.keys(input).every(key => key === "permission"), "邀请参数无效");
  const mode=permission(input.permission), token=randomToken(), id=randomToken().slice(0,32), expiresAt=now()+7*86400;
  await env.DB.query("INSERT INTO collaboration_invitations(id,owner_id,token_hash,permission,created_at,expires_at) VALUES($1,$2,$3,$4,$5,$6)", [id,tenant.id,await sha(token),mode,now(),expiresAt]);
  return {id,permission:mode,token,expiresAt};
}
export async function collaborationInvitation(env: Env, token: string) {
  const invite=await env.DB.prepare("SELECT * FROM collaboration_invitations WHERE token_hash=?").bind(await sha(token)).first<Invitation>();
  if (!invite || invite.revoked_at || invite.expires_at<=now()) throw new ApiError(410,"COLLABORATION_INVITATION_EXPIRED","邀请已失效，请主账号重新发送");
  const owner=await loadPortfolio(env.DB,invite.owner_id,"none");
  if (!owner || owner.status!=="active" || !collaborationEligible(owner)) throw new ApiError(410,"COLLABORATION_INVITATION_EXPIRED","邀请暂不可用，请联系主账号");
  const home=JSON.parse(owner.home_json);
  return {ownerId:owner.id,name:home.name,logo:home.logo,permission:invite.permission,expiresAt:invite.expires_at,accepted:Boolean(invite.accepted_at)};
}
export async function acceptCollaborationInvitation(env: Env, actor: Tenant, token: string) {
  const id=actorId(actor), hash=await sha(token);
  return env.DB.transaction(async db => {
    const invite=(await db.query<Invitation>("SELECT * FROM collaboration_invitations WHERE token_hash=$1 FOR UPDATE",[hash])).results[0];
    if (!invite || invite.revoked_at || invite.expires_at<=now()) throw new ApiError(410,"COLLABORATION_INVITATION_EXPIRED","邀请已失效，请主账号重新发送");
    requireValue(invite.owner_id!==id,"不能接受自己发出的邀请");
    const owner=await loadPortfolio(db,invite.owner_id,"none");
    if (!owner || owner.status!=="active") throw new ApiError(410,"COLLABORATION_INVITATION_EXPIRED","主账号暂不可用");
    eligible(owner);
    if (invite.accepted_at) {
      const member=await db.prepare("SELECT member_id FROM collaboration_members WHERE owner_id=? AND member_id=?").bind(invite.owner_id,id).first();
      if (invite.accepted_by!==id || !member) throw new ApiError(409,"COLLABORATION_INVITATION_USED","此邀请已被使用");
    } else {
      const added=await db.query("INSERT INTO collaboration_members(owner_id,member_id,permission,created_at) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",[invite.owner_id,id,invite.permission,now()]);
      if (!added.meta.changes) throw new ApiError(409,"COLLABORATION_ALREADY_JOINED","你已加入此工作台，请主账号调整权限");
      await db.query("UPDATE collaboration_invitations SET accepted_by=$2,accepted_at=$3 WHERE id=$1",[invite.id,id,now()]);
    }
    return scopedSession(db,id,invite.owner_id,actor.auth_version);
  });
}
export async function updateCollaborationMember(env: Env, owner: Tenant, memberId: string, input?: Record<string, unknown>) {
  ownerOnly(owner);requireValue(memberId!==owner.id,"不能修改或移除主账号");
  if (input) eligible(owner);
  const mode=input ? permission(input.permission) : null;
  if (input) requireValue(Object.keys(input).every(key=>key==='permission'),"权限参数无效");
  await env.DB.transaction(async db=>{
    const changed=mode ? await db.query("UPDATE collaboration_members SET permission=$3 WHERE owner_id=$1 AND member_id=$2",[owner.id,memberId,mode])
      : await db.query("DELETE FROM collaboration_members WHERE owner_id=$1 AND member_id=$2",[owner.id,memberId]);
    if (!changed.meta.changes) throw new ApiError(404,"COLLABORATION_MEMBER_NOT_FOUND","成员不存在或已被移除");
  });
  return {ok:true};
}
export async function revokeCollaborationInvitation(env: Env, owner: Tenant, id: string) {
  ownerOnly(owner);
  const result=await env.DB.query("UPDATE collaboration_invitations SET revoked_at=$3 WHERE id=$1 AND owner_id=$2 AND accepted_at IS NULL AND revoked_at IS NULL",[id,owner.id,now()]);
  if (!result.meta.changes) throw new ApiError(404,"COLLABORATION_INVITATION_NOT_FOUND","邀请不存在或已被接受");
  return {ok:true};
}
