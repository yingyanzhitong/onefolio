import { writePortfolio } from "./portfolio-store";
import { removeObject } from "./cos";
import { observe, safeError } from "./observation";
import { ownerHome } from "./work-password";
import {
  now,
  requireValue,
  ApiError,
  type Env,
  type HomePage,
  type Tenant,
} from "./types";

function releasePolicy(env: Env) {
  return (env.MEDIA_RELEASE_TENANTS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

export function mediaReleaseEnabled(env: Env, tenantId: string) {
  const policy = releasePolicy(env);
  return policy.includes("*") || policy.includes(tenantId);
}

export function workMediaIds(work: HomePage["works"][number]) {
  const uuid =
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  const ids = new Set<string>();
  for (const item of work.detail?.media || [])
    if (uuid.test(item.id)) ids.add(item.id);
  const urls = [
    work.cover,
    work.cutCover,
    work.headerImage,
    work.videoUrl,
    ...work.images,
    ...(work.detail?.media || []).flatMap((item) => [item.url, item.poster]),
  ];
  for (const value of urls) {
    if (!value) continue;
    try {
      const filename = new URL(value).pathname.split("/").at(-1) || "";
      const id = filename.replace(/\.(?:jpg|png|webp|mp4)$/i, "");
      if (uuid.test(id)) ids.add(id);
    } catch {
      /* 本地素材与旧版相对地址不是本账号上传对象。 */
    }
  }
  return [...ids];
}

const unreferencedMediaSql = `NOT EXISTS(SELECT 1 FROM work_media m WHERE m.tenant_id=u.tenant_id AND (m.upload_id=u.id OR position(u.id in m.metadata::text)>0))
  AND NOT EXISTS(SELECT 1 FROM works w WHERE w.tenant_id=u.tenant_id AND (w.cover_upload_id=u.id OR position(u.id in (w.metadata||w.display_settings)::text)>0))
  AND NOT EXISTS(SELECT 1 FROM home_settings h WHERE h.tenant_id=u.tenant_id AND position(u.id in (h.profile||h.appearance||h.hero_media||jsonb_build_object('categories',h.categories,'collections',h.collections,'navigation',h.navigation))::text)>0)
  AND NOT EXISTS(SELECT 1 FROM tenants t WHERE t.id=u.tenant_id AND position(u.id in t.business_settings::text)>0)
  AND NOT EXISTS(SELECT 1 FROM service_packages p WHERE p.tenant_id=u.tenant_id AND position(u.id in p.metadata::text)>0)
  AND NOT EXISTS(SELECT 1 FROM selection_photos p WHERE p.tenant_id=u.tenant_id AND (p.object_key=u.object_key OR position(u.id in p.metadata::text)>0))
  AND NOT EXISTS(SELECT 1 FROM (SELECT metadata FROM selection_projects WHERE tenant_id=u.tenant_id
        UNION ALL SELECT metadata FROM customers WHERE tenant_id=u.tenant_id AND deleted_at=0
        UNION ALL SELECT metadata FROM customer_ledger WHERE tenant_id=u.tenant_id
        UNION ALL SELECT metadata FROM schedules WHERE tenant_id=u.tenant_id
        UNION ALL SELECT metadata FROM bookings WHERE tenant_id=u.tenant_id) r WHERE position(u.id in r.metadata::text)>0)
  AND NOT EXISTS(SELECT 1 FROM example_entries e WHERE position(u.id in e.image_url)>0)
  AND NOT EXISTS(SELECT 1 FROM feedbacks f WHERE f.tenant_id=u.tenant_id AND position(u.id in f.images::text)>0)`;

export async function releaseUnreferencedMedia(
  db: Env["DB"],
  tenantId: string,
  ids: string[],
  reason: "explicit-release" | "abandoned-upload" = "explicit-release",
) {
  if (!db.inTransaction) throw new Error("MEDIA_RELEASE_TRANSACTION_REQUIRED");
  const stamp = now(),
    prefix = `yingji/published/${tenantId}/`;
  if (!ids.length) return 0;
  const result = await db.query(
    `UPDATE uploads u SET released_at=$1 WHERE u.tenant_id=$2 AND u.status='complete' AND u.released_at IS NULL
      AND u.id=ANY($3::text[]) AND starts_with(u.object_key,$4)
      AND ${unreferencedMediaSql}
      RETURNING u.id`,
    [stamp, tenantId, ids, prefix],
  );
  if (result.results.length)
    await db.query(
      `INSERT INTO media_deletions(upload_id,tenant_id,object_key,queued_at,reason)
      SELECT id,tenant_id,object_key,$1,$4 FROM uploads WHERE tenant_id=$2 AND id=ANY($3::text[]) ON CONFLICT(upload_id) DO NOTHING`,
      [stamp, tenantId, result.results.map((row) => row.id), reason],
    );
  return result.meta.changes;
}

export async function deleteWorkAndReleaseMedia(
  env: Env,
  tenant: Tenant,
  home: HomePage,
  work: HomePage["works"][number],
) {
  const released = await env.DB.transaction(async (db) => {
    await writePortfolio(db, tenant, home);
    return releaseUnreferencedMedia(db, tenant.id, workMediaIds(work));
  });
  if (released)
    observe(env, "info", "quota.released", {
      tenantId: tenant.id,
      workId: work.id,
      files: released,
    });
  return { home: ownerHome(home), version: tenant.version + 1 };
}

// Give unfinished edits a day before considering their uploaded media abandoned.
export async function cleanupAbandonedUploads(env: Env) {
  const rows = await env.DB.query<{id: string; tenant_id: string}>(
    `SELECT u.id,u.tenant_id FROM uploads u JOIN tenants t ON t.id=u.tenant_id
      WHERE t.status='active' AND u.status='complete' AND u.released_at IS NULL
      AND u.created_at<$1 AND (u.lease_until IS NULL OR u.lease_until<$2)
      AND starts_with(u.object_key,'yingji/published/'||u.tenant_id||'/')
      AND ${unreferencedMediaSql}
      ORDER BY u.created_at,u.tenant_id,u.id LIMIT 30`,
    [now() - 86400, now()],
  );
  const tenants = new Map<string, string[]>();
  for (const row of rows.results) {
    const ids = tenants.get(row.tenant_id) || [];
    ids.push(row.id);
    tenants.set(row.tenant_id, ids);
  }
  for (const [tenantId, ids] of tenants) {
    const released = await env.DB.transaction(async (db) => {
      // Portfolio saves acquire this row lock before attaching media references.
      const account = await db.prepare("SELECT id FROM tenants WHERE id=? AND status='active' FOR UPDATE")
        .bind(tenantId).first();
      if (!account) return 0;
      const count = await releaseUnreferencedMedia(db, tenantId, ids, "abandoned-upload");
      if (count) await db.query("UPDATE tenants SET version=version+1 WHERE id=$1", [tenantId]);
      return count;
    });
    if (released) observe(env, "info", "media.abandoned.released", {tenantId, files: released});
  }
}

export async function cleanupReleasedMedia(env: Env) {
  const policy = releasePolicy(env);
  const rows = await env.DB.query<{
    upload_id: string;
    tenant_id: string;
    object_key: string;
    generation: number;
    expected_size: number;
    mime: string;
  }>(
    `SELECT q.upload_id,q.tenant_id,q.object_key,q.generation,u.expected_size,u.mime FROM media_deletions q
    JOIN uploads u ON u.id=q.upload_id AND u.tenant_id=q.tenant_id AND u.object_key=q.object_key
    JOIN tenants t ON t.id=q.tenant_id WHERE q.deleted_at IS NULL AND u.status='complete' AND u.released_at IS NOT NULL
    AND ($1::boolean OR q.tenant_id=ANY($2::text[]) OR t.status='closed' OR q.reason='abandoned-upload')
    ORDER BY COALESCE(q.attempted_at,0),q.queued_at,q.upload_id LIMIT 30`,
    [policy.includes("*"), policy],
  );
  for (const row of rows.results) {
    if (
      !row.object_key.startsWith(
        `yingji/published/${row.tenant_id}/${row.upload_id}.`,
      )
    )
      continue;
    const active = await env.DB.prepare(
      "UPDATE media_deletions SET attempted_at=?,attempts=attempts+1 WHERE upload_id=? AND generation=? AND deleted_at IS NULL",
    )
      .bind(now(), row.upload_id, row.generation)
      .run();
    if (!active.meta.changes) continue;
    try {
      if (row.expected_size > 32 * 1024 ** 2 && row.mime.startsWith("image/")) {
        await removeObject(env, row.object_key + ".thumb.jpg");
        await removeObject(env, row.object_key + ".preview.jpg");
      }
      await removeObject(env, row.object_key);
      await env.DB.prepare(
        "UPDATE media_deletions SET deleted_at=? WHERE upload_id=? AND generation=? AND deleted_at IS NULL",
      )
        .bind(now(), row.upload_id, row.generation)
        .run();
      observe(env, "info", "media.deleted", {
        tenantId: row.tenant_id,
        uploadId: row.upload_id,
      });
    } catch (error) {
      observe(env, "warn", "media.delete.failed", {
        tenantId: row.tenant_id,
        uploadId: row.upload_id,
        err: safeError(error),
      });
    }
  }
}

export async function requestMediaRelease(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
) {
  requireValue(
    Object.keys(input).length === 1 &&
      Array.isArray(input.keys) &&
      input.keys.length <= 100,
    "最多批量回收100个媒体对象",
  );
  const keys = [...new Set(input.keys as unknown[])];
  requireValue(
    keys.every(
      (key) =>
        typeof key === "string" &&
        key.startsWith("yingji/published/") &&
        key.length <= 500,
    ),
    "媒体路径无效",
  );
  if (!mediaReleaseEnabled(env, tenant.id))
    return { queued: 0, unchanged: keys.length };
  const queued = await env.DB.transaction(async (db) => {
    const account = await db
      .prepare(
        "SELECT id FROM tenants WHERE id=? AND status='active' AND auth_version=? FOR UPDATE",
      )
      .bind(tenant.id, tenant.auth_version ?? 1)
      .first();
    if (!account)
      throw new ApiError(401, "UNAUTHORIZED", "登录状态已变化，请重新登录");
    const rows = await db.query<{ id: string }>(
      "SELECT id FROM uploads WHERE tenant_id=$1 AND object_key=ANY($2::text[])",
      [tenant.id, keys],
    );
    const released = await releaseUnreferencedMedia(
      db,
      tenant.id,
      rows.results.map((row) => row.id),
    );
    if (released)
      await db.query("UPDATE tenants SET version=version+1 WHERE id=$1", [
        tenant.id,
      ]);
    return released;
  });
  return { queued, unchanged: keys.length - queued };
}
