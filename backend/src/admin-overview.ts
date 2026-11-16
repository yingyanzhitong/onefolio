import {signedCosHeaders} from "./cos";
import {ApiError, requireValue, text, type Env, type Tenant} from './types';

export type AdminSection = 'payments' | 'referrals' | 'feedback';
export async function adminOverview(env: Env, actor: Tenant, section: AdminSection, url: URL) {
  if (actor.role !== 'admin') throw new ApiError(403, 'ADMIN_REQUIRED', '仅管理员可查看管理信息');
  const page = Number(url.searchParams.get('page') || 1), pageSize = 20;
  requireValue(Number.isSafeInteger(page) && page >= 1 && page <= 100000, '页码无效');
  const keyword = text(url.searchParams.get('keyword') || '', '搜索内容', 100, false);
  const status = text(url.searchParams.get('status') || '', '状态', 30, false);
  const statuses = section === 'payments' ? ['pending','delivered','refunded','closed']
    : section === 'feedback' ? ['submitted','processing','resolved','closed'] : [];
  requireValue(!status || statuses.includes(status), '状态无效');
  return env.DB.transaction(async db => {
    // Recheck identity inside the same snapshot used to read platform data.
    const current = (await db.query<{role: string; status: string; auth_version: number}>(
      'SELECT role,status,auth_version FROM tenants WHERE id=$1', [actor.id])).results[0];
    if (!current || current.status !== 'active' || current.auth_version !== actor.auth_version)
      throw new ApiError(401, 'UNAUTHORIZED', '登录状态已变化，请重新登录');
    if (current.role !== 'admin') throw new ApiError(403, 'ADMIN_REQUIRED', '仅管理员可查看管理信息');
    if (section === 'payments') {
      const source = `FROM virtual_payment_orders o LEFT JOIN home_settings h ON h.tenant_id=o.tenant_id
        WHERE ($1='' OR strpos(lower(o.tenant_id),lower($1))>0 OR strpos(lower(o.id),lower($1))>0
          OR strpos(lower(COALESCE(h.profile->>'name','')),lower($1))>0)
        AND ($2='' OR o.status=$2)`;
      const summary = (await db.query(`SELECT COUNT(*) total,
        COUNT(*) FILTER(WHERE o.status='delivered') "deliveredCount",
        COALESCE(SUM(o.sale_price_fen::bigint*o.quantity) FILTER(WHERE o.status='delivered' AND o.environment=0),0)::bigint "paidFen",
        COALESCE(SUM(o.sale_price_fen::bigint*o.quantity) FILTER(WHERE o.status='refunded' AND o.environment=0),0)::bigint "refundedFen" ${source}`, [keyword,status])).results[0];
      const items = (await db.query(`SELECT o.id,o.tenant_id "accountId",COALESCE(h.profile->>'name','未命名账号') "accountName",
        COALESCE(h.profile->>'logo','') "avatarUrl",
        o.product->>'name' name,o.action,o.status,o.environment,o.sale_price_fen "unitPriceFen",o.quantity,
        (o.sale_price_fen::bigint*o.quantity)::bigint "amountFen",o.created_at "createdAt",o.paid_at "paidAt",
        o.delivered_at "deliveredAt",o.expires_at "expiresAt" ${source}
        ORDER BY o.created_at DESC,o.id DESC LIMIT $3 OFFSET $4`, [keyword,status,pageSize,(page-1)*pageSize])).results;
      return {...summary,summary,items,page,pageSize};
    }
    if (section === 'referrals') {
      const source = `FROM referrals r LEFT JOIN home_settings inviter ON inviter.tenant_id=r.inviter_id
        LEFT JOIN home_settings invitee ON invitee.tenant_id=r.invitee_id
        WHERE ($1='' OR strpos(lower(r.inviter_id),lower($1))>0 OR strpos(lower(r.invitee_id),lower($1))>0
          OR strpos(lower(COALESCE(inviter.profile->>'name','')),lower($1))>0
          OR strpos(lower(COALESCE(invitee.profile->>'name','')),lower($1))>0)`;
      const summary = (await db.query(`SELECT COUNT(*) total,COUNT(DISTINCT r.inviter_id) "inviterCount",
        COUNT(*) FILTER(WHERE EXISTS(SELECT 1 FROM referral_purchases p WHERE p.invitee_id=r.invitee_id)) "purchasedCount"
        ${source}`, [keyword])).results[0];
      const items = (await db.query(`SELECT r.inviter_id "inviterId",COALESCE(inviter.profile->>'name','未命名账号') "inviterName",
        COALESCE(inviter.profile->>'logo','') "inviterAvatarUrl",
        r.invitee_id "inviteeId",COALESCE(invitee.profile->>'name','未命名账号') "inviteeName",
        COALESCE(invitee.profile->>'logo','') "inviteeAvatarUrl",r.created_at "createdAt",
        (SELECT COUNT(*) FROM referral_purchases p WHERE p.invitee_id=r.invitee_id) "purchaseCount",
        COALESCE((SELECT SUM(days) FROM referral_rewards w WHERE w.invitee_id=r.invitee_id AND w.tenant_id=r.inviter_id AND applied_at>0),0)::bigint "appliedDays",
        COALESCE((SELECT SUM(days) FROM referral_rewards w WHERE w.invitee_id=r.invitee_id AND w.tenant_id=r.inviter_id AND applied_at=0),0)::bigint "pendingDays"
        ${source} ORDER BY r.created_at DESC,r.invitee_id DESC LIMIT $2 OFFSET $3`, [keyword,pageSize,(page-1)*pageSize])).results;
      return {...summary,summary,items,page,pageSize};
    }
    const source = `FROM feedbacks f LEFT JOIN home_settings h ON h.tenant_id=f.tenant_id
      WHERE ($1='' OR strpos(lower(f.tenant_id),lower($1))>0 OR strpos(lower(f.content),lower($1))>0
        OR strpos(lower(COALESCE(h.profile->>'name','')),lower($1))>0) AND ($2='' OR f.status=$2)`;
    const summary = (await db.query(`SELECT COUNT(*) total,
      COUNT(*) FILTER(WHERE f.status='submitted') "submittedCount",
      COUNT(*) FILTER(WHERE f.status='processing') "processingCount",
      COUNT(*) FILTER(WHERE f.status IN ('resolved','closed')) "resolvedCount" ${source}`, [keyword,status])).results[0];
    const items = (await db.query(`SELECT f.id,f.tenant_id "accountId",COALESCE(h.profile->>'name','未命名账号') "accountName",
      COALESCE(h.profile->>'logo','') "avatarUrl",
      f.content,f.status,f.images,jsonb_array_length(f.images) "imageCount",f.diagnostics->>'appVersion' "appVersion",
      f.diagnostics->>'page' page,f.created_at "createdAt",f.updated_at "updatedAt" ${source}
      ORDER BY f.created_at DESC,f.id DESC LIMIT $3 OFFSET $4`, [keyword,status,pageSize,(page-1)*pageSize])).results;
    const records = await Promise.all(items.map(async item => {
      const {images, ...record} = item as Record<string, any>;
      const imageUrls: string[] = [];
      if (env.COS_SECRET_ID && env.COS_SECRET_KEY) for (const image of images) {
        if (typeof image.objectKey !== 'string' || ![`yingji/published/_feedback/${record.accountId}/`, `yingji/published/${record.accountId}/feedback/`].some(prefix => image.objectKey.startsWith(prefix))
          || image.objectKey.split('/').some((part: string) => part === '..' || part === '.')) continue;
        const url = new URL(`https://${env.COS_BUCKET}.cos.${env.COS_REGION}.myqcloud.com/` + image.objectKey.split('/').map(encodeURIComponent).join('/'));
        const signed = await signedCosHeaders(env, url, 'GET');
        url.search = signed.authorization;
        imageUrls.push(url.href);
      }
      return {...record,imageUrls};
    }));
    return {...summary,summary,items: records,page,pageSize};
  }, {readOnly: true, repeatableRead: true});
}
