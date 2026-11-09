import {randomToken} from "./crypto";
import {desktopStoragePlans} from "./desktop-membership";
import {membershipHome} from "./membership";
import {ApiError, now, requireValue, text, type Env, type Tenant} from "./types";

const GiB = 1024 ** 3;
export const storageOffers = [...desktopStoragePlans].sort((a, b) => a.size - b.size).map(plan => ({id: `${plan.size}g`, additionalGiB: plan.size, monthlyPrice: plan.price}));
const baseGiB = {basic: 20, advanced: 40, professional: 60, team: 100};
interface StorageRequest {id: string; tenant_id: string; request_key: string; additional_gib: number; status: "pending" | "applied" | "cancelled"; created_at: number; resolved_at: number | null; quota_before_bytes: number | null; quota_after_bytes: number | null;}
const publicRequest = (row: StorageRequest) => ({id: row.id, additionalGiB: row.additional_gib, status: row.status, createdAt: row.created_at, resolvedAt: row.resolved_at, quotaAfterBytes: row.quota_after_bytes});
export function storageEligible(tenant: Tenant) {
  const home = membershipHome(tenant);
  return [1, 2, 3, 4].includes(home.memberStatus ?? ({basic: 1, advanced: 2, professional: 3, team: 4}[tenant.plan]));
}
export function storageQuota(tenant: Tenant) {
  const baseBytes = Math.min(tenant.quota_bytes, baseGiB[tenant.plan] * GiB);
  return {totalBytes: tenant.quota_bytes, usedBytes: tenant.used_bytes, reservedBytes: tenant.reserved_bytes,
    availableBytes: Math.max(0, tenant.quota_bytes - tenant.used_bytes - tenant.reserved_bytes),
    baseBytes, expansionBytes: Math.max(0, tenant.quota_bytes - baseBytes)};
}
export async function storageInfo(env: Env, tenant: Tenant) {
  const records = await env.DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? ORDER BY created_at DESC,id DESC LIMIT 20").bind(tenant.id).all<StorageRequest>();
  const expiry = Date.parse(membershipHome(tenant).membershipExpiresAt || "");
  const remainingMonths = Number.isFinite(expiry) && expiry > Date.now() ? Math.ceil((expiry - Date.now()) / (30 * 86400000)) : null;
  return {remainingMonths, quota: storageQuota(tenant), eligible: storageEligible(tenant), offers: storageOffers,
    paymentAvailable: false, mode: "manual" as const, requests: records.results.map(publicRequest)};
}
export async function requestStorage(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  requireValue(Object.keys(input).every(key => ["offerId", "requestKey"].includes(key)), "扩容申请字段无效");
  const offer = storageOffers.find(item => item.id === input.offerId);
  requireValue(offer, "请选择有效的扩容容量");
  const requestKey = text(input.requestKey, "申请编号", 80);
  requireValue(/^[a-zA-Z0-9_-]{16,80}$/.test(requestKey), "申请编号无效");
  const existing = await env.DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND request_key=?").bind(tenant.id, requestKey).first<StorageRequest>();
  if (existing) {
    requireValue(existing.additional_gib === offer.additionalGiB, "申请编号已用于其他容量");
    return publicRequest(existing);
  }
  if (!storageEligible(tenant)) throw new ApiError(403, "STORAGE_MEMBER_REQUIRED", "请先开通或续费会员，再申请扩容");
  const result = await env.DB.batch([
    env.DB.prepare("INSERT INTO storage_expansion_requests(id,tenant_id,request_key,additional_gib,created_at) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM storage_expansion_requests WHERE tenant_id=? AND status='pending') ON CONFLICT DO NOTHING")
      .bind(randomToken().slice(0, 24), tenant.id, requestKey, offer.additionalGiB, now(), tenant.id),
    env.DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND request_key=?").bind(tenant.id, requestKey),
  ]);
  const record = result[1].results[0] as unknown as StorageRequest | undefined;
  if (!record) throw new ApiError(409, "STORAGE_REQUEST_PENDING", "已有待处理的扩容申请，请先查看或取消");
  requireValue(record.additional_gib === offer.additionalGiB, "申请编号已用于其他容量");
  return publicRequest(record);
}
export async function cancelStorage(env: Env, tenant: Tenant, id: string) {
  await env.DB.prepare("UPDATE storage_expansion_requests SET status='cancelled',resolved_at=? WHERE tenant_id=? AND id=? AND status='pending'").bind(now(), tenant.id, id).run();
  const record = await env.DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND id=?").bind(tenant.id, id).first<StorageRequest>();
  if (!record) throw new ApiError(404, "STORAGE_REQUEST_NOT_FOUND", "扩容申请不存在");
  if (record.status !== "cancelled") throw new ApiError(409, "STORAGE_REQUEST_RESOLVED", "申请已开通，不能取消");
  return publicRequest(record);
}
// 仅供服务器运维脚本使用，不提供客户端开通或伪造支付入口。
export async function applyStorage(env: Env, tenantId: string, requestId: string) {
  const tenant = await env.DB.prepare("SELECT * FROM tenants WHERE id=? AND NOT EXISTS (SELECT 1 FROM account_security WHERE tenant_id=tenants.id AND (closed_at>0 OR closure_requested_at>0))").bind(tenantId).first<Tenant>();
  const record = await env.DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND id=?").bind(tenantId, requestId).first<StorageRequest>();
  if (!tenant || !record) throw new ApiError(404, "STORAGE_REQUEST_NOT_FOUND", "账号或扩容申请不存在");
  if (record.status === "applied") return publicRequest(record);
  requireValue(record.status === "pending", "申请已取消，不能开通");
  requireValue(storageEligible(tenant), "会员已失效，请先续费后再开通扩容");
  const after = tenant.quota_bytes + record.additional_gib * GiB;
  requireValue(Number.isSafeInteger(after), "扩容容量超过可处理范围");
  // 请求状态与容量一起原子更新；容量、版本与会员状态的比较防止并发重复发放。
  const results = await env.DB.batch([
    env.DB.prepare("UPDATE tenants SET quota_bytes=?,version=version+1 WHERE id=? AND version=? AND quota_bytes=? AND home_json=? AND plan=? AND EXISTS (SELECT 1 FROM storage_expansion_requests WHERE id=? AND tenant_id=? AND status='pending') AND NOT EXISTS (SELECT 1 FROM account_security WHERE tenant_id=tenants.id AND (closed_at>0 OR closure_requested_at>0))")
      .bind(after, tenantId, tenant.version, tenant.quota_bytes, tenant.home_json, tenant.plan, requestId, tenantId),
    env.DB.prepare("UPDATE storage_expansion_requests SET status='applied',resolved_at=?,quota_before_bytes=?,quota_after_bytes=? WHERE tenant_id=? AND id=? AND status='pending' AND changes()=1")
      .bind(now(), tenant.quota_bytes, after, tenantId, requestId),
    env.DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND id=?").bind(tenantId, requestId),
  ]);
  const applied = results[2].results[0] as unknown as StorageRequest;
  if (applied.status !== "applied") throw new ApiError(409, "STORAGE_CONFLICT", "账号状态已变化，请核对后重新处理");
  return publicRequest(applied);
}
