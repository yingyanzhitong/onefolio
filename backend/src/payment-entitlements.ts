import type {PostgresDatabase} from "./postgres";
import {now} from "./types";

const GiB = 1024 ** 3;
export const planLevels: Record<string, number> = {basic: 1, advanced: 2, professional: 3, team: 4};
const spaces: Record<string, number> = {basic: 20, advanced: 40, professional: 60, team: 100};
interface MembershipState {plan: string; member_status: number | null; membership_expires_at: number | null; quota_bytes: number;}
interface AccountState extends MembershipState {used_bytes: number; reserved_bytes: number; payment_quota_limit: number | null;}
interface Grant {product: {kind: string; plan: string; spaceGiB: number}; starts_at: number; expires_at: number;}
const snapshot = (row: MembershipState): MembershipState => ({plan: row.plan, member_status: row.member_status, membership_expires_at: row.membership_expires_at, quota_bytes: row.quota_bytes});

// 调用方先锁定账号。同一事务内计算权益和上传额度，不删除超额的历史文件。
export async function applyPaymentEntitlements(db: PostgresDatabase, tenantId: string, stamp = now()) {
  const row = (await db.query<AccountState>("SELECT plan,member_status,membership_expires_at,quota_bytes,used_bytes,reserved_bytes,payment_quota_limit FROM tenants WHERE id=$1 FOR UPDATE", [tenantId])).results[0];
  if (!row) return;
  const record = (await db.query<{baseline_state: MembershipState; applied_state: MembershipState}>("SELECT * FROM virtual_payment_baselines WHERE tenant_id=$1", [tenantId])).results[0];
  if (!record) return;
  let baseline = record.baseline_state;
  const baselineChanged = JSON.stringify(snapshot(row)) !== JSON.stringify(snapshot(record.applied_state));
  if (baselineChanged) {
    // 管理员显式分配的当前权益成为新基线，已付订单保留支付记录。
    baseline = snapshot(row);
    await db.query("UPDATE virtual_payment_orders SET revoked_at=$2 WHERE tenant_id=$1 AND status='delivered' AND revoked_at IS NULL", [tenantId, stamp]);
    await db.query("UPDATE virtual_payment_baselines SET baseline_state=$2::jsonb WHERE tenant_id=$1", [tenantId, JSON.stringify(baseline)]);
  }
  const grants = (await db.query<Grant>("SELECT product,starts_at,expires_at FROM virtual_payment_orders WHERE tenant_id=$1 AND status='delivered' AND revoked_at IS NULL ORDER BY starts_at,id", [tenantId])).results;
  const activeBaseline = [1, 2, 3, 4].includes(baseline.member_status ?? planLevels[baseline.plan]) && (!baseline.membership_expires_at || baseline.membership_expires_at > stamp);
  const memberships = grants.filter(item => item.product.kind === "membership");
  const active = memberships.filter(item => item.starts_at <= stamp && item.expires_at > stamp);
  let plan = baseline.plan, status = activeBaseline ? baseline.member_status ?? planLevels[plan]
    : ([0, 5].includes(baseline.member_status ?? 0) ? baseline.member_status ?? 0 : 5);
  let expiry = baseline.membership_expires_at;
  for (const grant of active) {
    if (![1, 2, 3, 4].includes(status) || planLevels[grant.product.plan] >= planLevels[plan]) {
      plan = grant.product.plan; status = planLevels[plan];
      expiry = Math.max(expiry && baseline.plan === plan ? expiry : 0, grant.expires_at);
    }
  }
  if ([1, 2, 3, 4].includes(status)) {
    for (const grant of memberships) {
      if (grant.product.plan === plan && expiry && grant.starts_at <= expiry) expiry = Math.max(expiry, grant.expires_at);
    }
  } else if (memberships.length) {
    const latest = [...memberships].sort((a, b) => b.expires_at - a.expires_at)[0];
    plan = latest.product.plan;
    status = 5;
    expiry = Math.max(expiry || 0, ...memberships.map(item => item.expires_at));
  }
  const extra = Math.max(0, baseline.quota_bytes - spaces[baseline.plan] * GiB);
  const base = activeBaseline && plan === baseline.plan ? Math.min(baseline.quota_bytes, spaces[plan] * GiB)
    : ([1, 2, 3, 4].includes(status) ? spaces[plan] : 20) * GiB;
  const expansion = grants.filter(item => item.product.kind === "storage" && item.starts_at <= stamp && item.expires_at > stamp)
    .reduce((total, item) => total + item.product.spaceGiB * GiB, 0);
  const limit = base + extra + expansion;
  const next = {plan, member_status: status, membership_expires_at: expiry, quota_bytes: Math.max(limit, row.used_bytes + row.reserved_bytes)};
  const changed = JSON.stringify(snapshot(row)) !== JSON.stringify(next) || row.payment_quota_limit !== limit;
  if (changed) {
    await db.query("UPDATE tenants SET plan=$2,member_status=$3,membership_expires_at=$4,quota_bytes=$5,payment_quota_limit=$6,version=version+1 WHERE id=$1", [tenantId, plan, status, expiry, next.quota_bytes, limit]);
    await db.query("UPDATE home_settings SET profile=CASE WHEN $2::boolean THEN profile-'_membershipExpiresAt' ELSE profile END,content_version=content_version+1,permission_version=permission_version+1 WHERE tenant_id=$1", [tenantId, expiry !== row.membership_expires_at]);
  }
  if (changed || baselineChanged)
    await db.query("UPDATE virtual_payment_baselines SET applied_state=$2::jsonb WHERE tenant_id=$1", [tenantId, JSON.stringify(next)]);
  return limit;
}

export async function refreshPaymentEntitlements(db: PostgresDatabase, tenantId: string) {
  const existing = await db.prepare("SELECT tenant_id FROM virtual_payment_baselines WHERE tenant_id=?").bind(tenantId).first();
  if (!existing) return;
  return db.transaction(tx => applyPaymentEntitlements(tx, tenantId));
}

export async function capturePaymentBaseline(db: PostgresDatabase, tenantId: string) {
  await db.query(`INSERT INTO virtual_payment_baselines(tenant_id,baseline_state,applied_state)
    SELECT id,jsonb_build_object('plan',plan,'member_status',member_status,'membership_expires_at',membership_expires_at,'quota_bytes',quota_bytes),
      jsonb_build_object('plan',plan,'member_status',member_status,'membership_expires_at',membership_expires_at,'quota_bytes',quota_bytes)
    FROM tenants WHERE id=$1 ON CONFLICT DO NOTHING`, [tenantId]);
}
