import {loadPortfolio} from "./portfolio-store";
import {reminderStatements,reminderTime} from "./reminder-events";
import {randomToken, sha} from "./crypto";
import {hasActiveMembership, membershipHome} from "./membership";
import {requireValue, now, type Env, type Tenant} from "./types";

export const referralRules = [
  "通过邀请链接首次完成微信注册，双方各获得3天会员奖励。新用户获得3天初级版会员，邀请人的奖励按当前会员等级延期。",
  "邀请人需在会员有效期内领取延期奖励；未开通、已到期或未配置有效期时，奖励保留为待领取。奖励不折现、不转让。",
  "每个微信账号只能作为新用户参与一次，已有账号再次登录、重复打开链接或转发邀请不会重复发奖。请勿通过虚假账号刷取奖励。",
  "好友付费开通三月、半年、一年会员，对应延期7、15、30天。目前支付尚未开放，暂不产生付费开通奖励。",
];

// Called only for a newly inserted account inside its registration transaction.
export async function registrationReferral(env: Env, tenantId: string, code: string) {
  if(!env.DB.inTransaction) throw new Error("REFERRAL_TRANSACTION_REQUIRED");
  await env.DB.prepare(`INSERT INTO referrals(invitee_id,inviter_id,created_at)
    SELECT ?,c.tenant_id,? FROM referral_codes c JOIN tenants t ON t.id=c.tenant_id
    WHERE c.code=? AND c.tenant_id<>? AND t.status='active' ON CONFLICT(invitee_id) DO NOTHING`).bind(tenantId,now(),code,tenantId).run();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO referral_rewards(id,tenant_id,invitee_id,kind,days,created_at)
      SELECT 'welcome:'||invitee_id,invitee_id,invitee_id,'welcome',3,? FROM referrals WHERE invitee_id=? ON CONFLICT(id) DO NOTHING`).bind(now(),tenantId),
    env.DB.prepare(`INSERT INTO referral_rewards(id,tenant_id,invitee_id,kind,days,created_at)
      SELECT 'registration:'||invitee_id,inviter_id,invitee_id,'registration',3,? FROM referrals WHERE invitee_id=? ON CONFLICT(id) DO NOTHING`).bind(now(),tenantId),
  ]);
  const owners=(await env.DB.query<{id:string}>("SELECT invitee_id id FROM referrals WHERE invitee_id=$1 UNION SELECT inviter_id id FROM referrals WHERE invitee_id=$1 ORDER BY id",[tenantId])).results;
  for(const owner of owners) await claimReferralRewards(env,owner.id);
}

export async function claimReferralRewards(env: Env, tenantId: string) {
  const claim=async (db: Env["DB"])=>{
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE",[tenantId]);
    const stamp=now();
    const result=await db.query<{id:string;days:number}>(`UPDATE referral_rewards r SET applied_at=$1 FROM tenants t
      WHERE r.tenant_id=$2 AND t.id=r.tenant_id AND r.applied_at=0 AND t.status='active'
      AND (r.kind='welcome' OR (COALESCE(t.member_status,CASE t.plan WHEN 'basic' THEN 1 WHEN 'advanced' THEN 2 WHEN 'professional' THEN 3 ELSE 4 END) NOT IN (0,5)
        AND t.membership_expires_at>$1)) RETURNING r.id,r.days`,[stamp,tenantId]);
    for(const reward of result.results) await db.batch(reminderStatements({...env,DB:db},tenantId,"reward","reward:"+reward.id,
      {title:"邀请奖励已到账",subject:"邀请奖励",detail:`已获得${reward.days}天会员奖励。`,status:"已到账",time:reminderTime(stamp),page:"/packages/membership/invite",quantity:reward.days}));
    return result;
  };
  return env.DB.inTransaction ? claim(env.DB) : env.DB.transaction(claim);
}

// Server-only settlement hook for a future verified payment callback. No HTTP
// endpoint exposes this operation; a client cannot grant days or mark an order paid.
export async function recordReferralPurchase(env: Env, order: {orderId: string; inviteeId: string; months: 3 | 6 | 12}) {
  requireValue(typeof order.orderId === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(order.orderId) && [3,6,12].includes(order.months), "邀请订单无效");
  const stamp = now();
  await env.DB.transaction(async db=>{
    const context={...env,DB:db};
    await db.batch([
    db.prepare(`INSERT INTO referral_purchases(order_id,invitee_id,months,created_at)
      SELECT ?,invitee_id,?,? FROM referrals WHERE invitee_id=? ON CONFLICT(order_id) DO NOTHING`)
      .bind(order.orderId, order.months, stamp, order.inviteeId),
    db.prepare(`INSERT INTO referral_rewards(id,tenant_id,invitee_id,kind,days,created_at)
      SELECT 'purchase:'||p.order_id,r.inviter_id,r.invitee_id,'purchase',CASE p.months WHEN 3 THEN 7 WHEN 6 THEN 15 ELSE 30 END,p.created_at
      FROM referral_purchases p JOIN referrals r ON r.invitee_id=p.invitee_id WHERE p.order_id=? ON CONFLICT(id) DO NOTHING`).bind(order.orderId),
    ]);
    const owner=await db.prepare(`SELECT r.inviter_id FROM referral_purchases p JOIN referrals r ON r.invitee_id=p.invitee_id WHERE p.order_id=?`).bind(order.orderId).first<{inviter_id:string}>();
    if(owner) await claimReferralRewards(context,owner.inviter_id);
  });
}

export async function referralInfo(env: Env, tenant: Tenant, page: number) {
  requireValue(Number.isSafeInteger(page) && page >= 1 && page <= 10000, "页码无效");
  await env.DB.prepare("INSERT INTO referral_codes(tenant_id,code) VALUES(?,?) ON CONFLICT(tenant_id) DO NOTHING")
    .bind(tenant.id, randomToken().slice(0, 24)).run();
  await claimReferralRewards(env, tenant.id);
  const [code, counts, rewards, records, fresh] = await Promise.all([
    env.DB.prepare("SELECT code FROM referral_codes WHERE tenant_id=?").bind(tenant.id).first<{code: string}>(),
    env.DB.prepare(`SELECT COUNT(*) AS registered,COUNT(DISTINCT p.invitee_id) AS purchased FROM referrals r LEFT JOIN
      (SELECT DISTINCT invitee_id FROM referral_purchases) p ON p.invitee_id=r.invitee_id WHERE r.inviter_id=?`).bind(tenant.id).first(),
    env.DB.prepare(`SELECT COUNT(*) AS total,COALESCE(SUM(CASE WHEN applied_at>0 THEN days ELSE 0 END),0)::bigint AS "appliedDays",
      COALESCE(SUM(CASE WHEN applied_at=0 THEN days ELSE 0 END),0)::bigint AS "pendingDays" FROM referral_rewards WHERE tenant_id=?`).bind(tenant.id).first(),
    env.DB.prepare(`SELECT id,kind,days,created_at AS "createdAt",applied_at AS "appliedAt" FROM referral_rewards
      WHERE tenant_id=? ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET ?`).bind(tenant.id, (page - 1) * 20).all(),
    loadPortfolio(env.DB,tenant.id),
  ]);
  const home = membershipHome(fresh!);
  return {code: code!.code, ...counts, ...rewards, page, pageSize: 20,
    membership: {active: hasActiveMembership(fresh!), expiresAt: home.membershipExpiresAt || "", plan: fresh!.plan},
    rules: referralRules, paymentAvailable: false,
    records: await Promise.all(records.results.map(async item => ({...item, id: await sha(String(item.id))})))};
}
