import {loadPortfolio} from "./portfolio-store";
import {reminderStatements,reminderTime} from "./reminder-events";
import {randomToken} from "./crypto";
import {desktopStoragePlans} from "./desktop-membership";
import {membershipHome} from "./membership";
import {remainingMembershipMonths} from "../../src/domain/membership-period";
import {storagePaymentProducts} from "../../src/domain/payment-products";
import {paymentConfigured} from "./virtual-payment-provider";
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
  const remainingMonths = remainingMembershipMonths(membershipHome(tenant).membershipExpiresAt);
  return {remainingMonths, quota: storageQuota(tenant), eligible: storageEligible(tenant), offers: storageOffers,
    paymentAvailable: paymentConfigured(env), mode: paymentConfigured(env) ? "virtual" : "manual",
    requests: records.results.map(publicRequest),
    paymentProducts: storagePaymentProducts.map(item => ({productId: item.productId, additionalGiB: item.spaceGiB, monthlyPrice: item.priceFen / 100,
      totalFen: remainingMonths ? item.priceFen * remainingMonths : null}))};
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
  const result=await env.DB.transaction(async db=>{
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE",[tenant.id]);
    const current=await loadPortfolio(db,tenant.id);
    if(!current || current.status!=='active') throw new ApiError(409,"ACCOUNT_CHANGED","账号状态已变化，请重新登录");
    if(!storageEligible(current)) throw new ApiError(403,"STORAGE_MEMBER_REQUIRED","请先开通或续费会员，再申请扩容");
    return db.batch([
    db.prepare("INSERT INTO storage_expansion_requests(id,tenant_id,request_key,additional_gib,created_at) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM storage_expansion_requests WHERE tenant_id=? AND status='pending') ON CONFLICT DO NOTHING")
      .bind(randomToken().slice(0, 24), tenant.id, requestKey, offer.additionalGiB, now(), tenant.id),
    db.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND request_key=?").bind(tenant.id, requestKey),
    ]);
  });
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
  return env.DB.transaction(async db=>{
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE",[tenantId]);
    const tenant=await loadPortfolio(db,tenantId);
    const record=await db.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND id=? FOR UPDATE")
      .bind(tenantId,requestId).first<StorageRequest>();
    if(!tenant || tenant.status!=='active' || !record) throw new ApiError(404,"STORAGE_REQUEST_NOT_FOUND","账号或扩容申请不存在");
    if(record.status==='applied') return publicRequest(record);
    requireValue(record.status==='pending',"申请已取消，不能开通");
    requireValue(storageEligible(tenant),"会员已失效，请先续费后再开通扩容");
    const after=tenant.quota_bytes+record.additional_gib*GiB,stamp=now();
    requireValue(Number.isSafeInteger(after),"扩容容量超过可处理范围");
    await db.prepare("UPDATE tenants SET quota_bytes=?,version=version+1 WHERE id=?").bind(after,tenantId).run();
    await db.prepare("UPDATE home_settings SET content_version=content_version+1 WHERE tenant_id=?").bind(tenantId).run();
    await db.prepare(`UPDATE storage_expansion_requests SET status='applied',resolved_at=?,quota_before_bytes=?,quota_after_bytes=? WHERE id=? AND tenant_id=?`)
      .bind(stamp,tenant.quota_bytes,after,requestId,tenantId).run();
    await db.batch(reminderStatements({...env,DB:db},tenantId,"storage","storage:"+requestId,
      {title:"扩容已开通",subject:"存储空间扩容",detail:`已增加${record.additional_gib}G存储空间。`,status:"已开通",time:reminderTime(stamp),page:"/packages/membership/storage",quantity:record.additional_gib}));
    return publicRequest({...record,status:'applied',resolved_at:stamp,quota_before_bytes:tenant.quota_bytes,quota_after_bytes:after});
  });
}
