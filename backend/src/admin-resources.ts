import {createHash, createHmac} from 'node:crypto';
import {ApiError, now, type Env, type Tenant} from './types';

type TrafficPackage = {Id: number; Type: string; Bytes: number; BytesUsed: number; Status: string; Area: string; EnableTime: string; ExpireTime: string};
async function trafficPackages(env: Env, offset: number) {
  const id = env.CLOUD_SECRET_ID || env.COS_SECRET_ID, key = env.CLOUD_SECRET_KEY || env.COS_SECRET_KEY;
  if (!id || !key) throw new ApiError(503, 'CLOUD_NOT_CONFIGURED', '请配置云资源查询凭据');
  const host = 'cdn.tencentcloudapi.com', stamp = now(), date = new Date(stamp * 1000).toISOString().slice(0,10);
  const payload = JSON.stringify({Offset: offset, Limit: 100});
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  const hmac = (secret: string | Buffer, value: string) => createHmac('sha256', secret).update(value).digest();
  const scope = `${date}/cdn/tc3_request`;
  const canonical = `POST\n/\n\ncontent-type:application/json\nhost:${host}\n\ncontent-type;host\n${hash(payload)}`;
  const signingKey = hmac(hmac(hmac('TC3' + key, date), 'cdn'), 'tc3_request');
  const signature = hmac(signingKey, `TC3-HMAC-SHA256\n${stamp}\n${scope}\n${hash(canonical)}`).toString('hex');
  try {
    const response = await (env.CLOUD_FETCH || fetch)(`https://${host}`, {
      method: 'POST', body: payload, signal: AbortSignal.timeout(10000),
      headers: {'content-type': 'application/json', 'x-tc-action': 'DescribeTrafficPackages',
        'x-tc-version': '2018-06-06', 'x-tc-timestamp': String(stamp),
        authorization: `TC3-HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=content-type;host, Signature=${signature}`},
    });
    const data = ((await response.json()) as {Response?: any}).Response;
    if (!response.ok || data?.Error || !Array.isArray(data?.TrafficPackages) || !Number.isSafeInteger(data.TotalCount))
      throw new Error('CLOUD_RESPONSE_INVALID');
    return data as {TrafficPackages: TrafficPackage[]; TotalCount: number};
  } catch {
    throw new ApiError(502, 'CLOUD_QUERY_FAILED', '腾讯云流量包查询失败，请检查查询权限后重试');
  }
}

export async function adminResources(env: Env, actor: Tenant, kind: 'cos' | 'cdn') {
  if (actor.role !== 'admin') throw new ApiError(403, 'ADMIN_REQUIRED', '仅管理员可查看云资源');
  if (kind === 'cos') {
    const usage = (await env.DB.query(`SELECT COALESCE(SUM(used_bytes),0)::bigint "usedBytes",
      COALESCE(SUM(reserved_bytes),0)::bigint "reservedBytes",COUNT(*) "accountCount" FROM tenants WHERE status<>'closed'`)).results[0];
    return {status: 'unavailable', checkedAt: now(), remainingBytes: null, usage,
      message: 'COS资源包余额暂未接通查询，请前往腾讯云控制台查看。平台已用存储量按账号计费记录统计。',
      consoleUrl: 'https://console.cloud.tencent.com/cos/package'};
  }
  const cacheKey = `admin-cdn-packages:${env.CLOUD_SECRET_ID || env.COS_SECRET_ID || ''}`;
  const cached = await env.CACHE.get('page', cacheKey);
  if (cached) return cached;
  const rows: TrafficPackage[] = [];
  let total = 1;
  while (rows.length < total) {
    const data = await trafficPackages(env, rows.length);
    if (data.TotalCount > 10000 || !data.TrafficPackages.length && rows.length < data.TotalCount)
      throw new ApiError(502, 'CLOUD_QUERY_FAILED', '腾讯云流量包分页数据无效，请稍后重试');
    rows.push(...data.TrafficPackages); total = data.TotalCount;
  }
  const stamp = now();
  const items = rows.map(row => {
    if (![row.Bytes,row.BytesUsed].every(value => Number.isSafeInteger(value) && value >= 0))
      throw new ApiError(502, 'CLOUD_QUERY_FAILED', '腾讯云流量包用量数据无效');
    const enabledAt = Date.parse(row.EnableTime.replace(' ', 'T') + '+08:00') / 1000;
    const expiresAt = Date.parse(row.ExpireTime.replace(' ', 'T') + '+08:00') / 1000;
    if (!Number.isFinite(enabledAt) || !Number.isFinite(expiresAt))
      throw new ApiError(502, 'CLOUD_QUERY_FAILED', '腾讯云流量包日期数据无效');
    return {id: String(row.Id), name: row.Type, totalBytes: row.Bytes, usedBytes: row.BytesUsed,
      remainingBytes: Math.max(0,row.Bytes-row.BytesUsed), status: row.Status, area: row.Area,
      enabledAt, expiresAt, active: row.Status === 'enabled' && enabledAt <= stamp && expiresAt > stamp};
  });
  const active = items.filter(item => item.active);
  const result = {status: 'available', checkedAt: stamp, items,
    totalBytes: active.reduce((sum,item) => sum+item.totalBytes,0),
    usedBytes: active.reduce((sum,item) => sum+item.usedBytes,0),
    remainingBytes: active.reduce((sum,item) => sum+item.remainingBytes,0),
    consoleUrl: 'https://console.cloud.tencent.com/cdn/package'};
  await env.CACHE.put('page', cacheKey, result, 60);
  return result;
}
