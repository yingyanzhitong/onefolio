import {removeObject} from "./cos";
import {observe, safeError} from "./observation";
import {ownerHome} from "./work-password";
import {ApiError, now, type Env, type HomePage, type Tenant} from "./types";

function releasePolicy(env: Env) {
  return (env.MEDIA_RELEASE_TENANTS || "").split(",").map(value=>value.trim()).filter(Boolean);
}

export function mediaReleaseEnabled(env: Env, tenantId: string) {
  const policy = releasePolicy(env);
  return policy.includes("*") || policy.includes(tenantId);
}

function workMediaIds(work: HomePage["works"][number]) {
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  const ids = new Set<string>();
  for (const item of work.detail?.media || []) if (uuid.test(item.id)) ids.add(item.id);
  const urls = [work.cover, work.cutCover, work.videoUrl, ...work.images,
    ...(work.detail?.media || []).flatMap(item=>[item.url, item.poster])];
  for (const value of urls) {
    if (!value) continue;
    try {
      const filename = new URL(value).pathname.split("/").at(-1) || "";
      const id = filename.replace(/\.(?:jpg|png|webp|mp4)$/i, "");
      if (uuid.test(id)) ids.add(id);
    } catch { /* 本地素材与旧版相对地址不是本账号上传对象。 */ }
  }
  return [...ids];
}

export async function deleteWorkAndReleaseMedia(env: Env, tenant: Tenant, home: HomePage, work: HomePage["works"][number]) {
  const serialized = JSON.stringify(home), ids = JSON.stringify(workMediaIds(work)), stamp = now();
  const prefix = `yingji/published/${tenant.id}/`;
  // 内容更新、上传墓碑、额度释放触发器及删除队列必须在同一个事务中提交。
  // 对剩余资料采用保守引用判断，保留封面/介绍/套餐/电脑端记录或案例仍使用的对象。
  const result = await env.DB.batch([
    env.DB.prepare("UPDATE tenants SET home_json=?,version=version+1 WHERE id=? AND version=?")
      .bind(serialized, tenant.id, tenant.version),
    env.DB.prepare(`UPDATE uploads SET released_at=? WHERE tenant_id=? AND status='complete' AND released_at IS NULL
      AND id IN (SELECT value FROM json_each(?)) AND substr(object_key,1,length(?))=?
      AND EXISTS (SELECT 1 FROM tenants WHERE tenants.id=uploads.tenant_id AND version=? AND home_json=? AND instr(home_json,uploads.id)=0)
      AND NOT EXISTS (SELECT 1 FROM desktop_records WHERE tenant_id=uploads.tenant_id AND instr(data,uploads.id)>0)
      AND NOT EXISTS (SELECT 1 FROM example_entries WHERE instr(image_url,uploads.id)>0)
      AND NOT EXISTS (SELECT 1 FROM feedbacks f,json_each(f.image_ids_json) image WHERE f.tenant_id=uploads.tenant_id AND image.value=uploads.id)`)
      .bind(stamp, tenant.id, ids, prefix, prefix, tenant.version+1, serialized),
    env.DB.prepare(`INSERT OR IGNORE INTO media_deletions(upload_id,tenant_id,object_key,queued_at)
      SELECT id,tenant_id,object_key,? FROM uploads WHERE tenant_id=? AND released_at=? AND id IN (SELECT value FROM json_each(?))
      AND EXISTS (SELECT 1 FROM tenants WHERE tenants.id=uploads.tenant_id AND version=? AND home_json=?)`)
      .bind(stamp, tenant.id, stamp, ids, tenant.version+1, serialized),
  ]);
  if (result[0].meta.changes !== 1) throw new ApiError(409, "VERSION_CONFLICT", "内容已更新，请刷新后重试");
  if (result[1].meta.changes) observe(env, "info", "quota.released", {tenantId:tenant.id, workId:work.id, files:result[1].meta.changes});
  return {home:ownerHome(home), version:tenant.version+1};
}

export async function cleanupReleasedMedia(env: Env) {
  const policy = releasePolicy(env);
  const rows = await env.DB.prepare(`SELECT q.upload_id,q.tenant_id,q.object_key,q.generation FROM media_deletions q
    JOIN uploads u ON u.id=q.upload_id AND u.tenant_id=q.tenant_id AND u.object_key=q.object_key
    WHERE q.deleted_at IS NULL AND u.status='complete' AND u.released_at IS NOT NULL
    AND (?=1 OR q.tenant_id IN (SELECT value FROM json_each(?)) OR EXISTS (SELECT 1 FROM account_security a WHERE a.tenant_id=q.tenant_id AND a.closed_at>0))
    ORDER BY coalesce(q.attempted_at,0),q.queued_at,q.upload_id LIMIT 30`)
    .bind(Number(policy.includes("*")), JSON.stringify(policy)).all<{upload_id:string;tenant_id:string;object_key:string;generation:number}>();
  for (const row of rows.results) {
    if (!row.object_key.startsWith(`yingji/published/${row.tenant_id}/${row.upload_id}.`)) continue;
    const active = await env.DB.prepare("UPDATE media_deletions SET attempted_at=?,attempts=attempts+1 WHERE upload_id=? AND generation=? AND deleted_at IS NULL")
      .bind(now(), row.upload_id, row.generation).run();
    if (!active.meta.changes) continue;
    try {
      await removeObject(env, row.object_key);
      await env.DB.prepare("UPDATE media_deletions SET deleted_at=? WHERE upload_id=? AND generation=? AND deleted_at IS NULL")
        .bind(now(), row.upload_id, row.generation).run();
      observe(env, "info", "media.deleted", {tenantId:row.tenant_id, uploadId:row.upload_id});
    } catch (error) {
      observe(env, "warn", "media.delete.failed", {tenantId:row.tenant_id, uploadId:row.upload_id, err:safeError(error)});
    }
  }
}
