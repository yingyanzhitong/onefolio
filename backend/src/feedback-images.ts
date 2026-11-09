import {confirmAndPublish, removeObject, requireMedia, uploadForm} from "./cos";
import {randomToken} from "./crypto";
import {observe, safeError} from "./observation";
import {ApiError, now, requireValue, text, type Env, type Tenant} from "./types";

interface FeedbackImage {
  id: string; tenant_id: string; request_key: string; original_name: string; mime: string; expected_size: number;
  staging_key: string; object_key: string; status: "reserved" | "complete" | "expired";
  authorization_expires_at: number; expires_at: number; created_at: number; feedback_id: string | null;
  lease_token: string | null; lease_until: number | null; staging_deleted_at: number | null; deleted_at: number | null;
}
export const feedbackCleanupCron = "0 19 * * *";

// 每天北京时间03:00清理，返回下一次执行的Unix秒时间戳。
export function nextFeedbackCleanupAt(stamp: number) {
  const today = Math.floor((stamp + 8 * 3600) / 86400) * 86400 - 8 * 3600 + 3 * 3600;
  return today > stamp ? today : today + 86400;
}

const extensions: Record<string, string> = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"};

export const feedbackImageRetentionSeconds = 30 * 86400;
export const feedbackObjectPrefix = "yingji/published/_feedback/";

export async function reserveFeedbackImage(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  requireMedia(env);
  requireValue(Object.keys(input).every(key => ["name", "mime", "size", "requestKey"].includes(key)), "反馈图片字段无效");
  const name = text(input.name, "文件名", 160), mime = text(input.mime, "图片类型", 80), requestKey = text(input.requestKey, "请求编号", 100);
  requireValue(/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey), "请求编号无效");
  requireValue(extensions[mime], "请选择JPG、PNG或WebP图片");
  requireValue(typeof input.size === "number" && Number.isSafeInteger(input.size) && input.size > 0 && input.size <= 5 * 1024 ** 2, "每张反馈图片不能超过5MB");
  const stamp = now(), id = crypto.randomUUID(), ext = extensions[mime];
  const results = await env.DB.batch([
    env.DB.prepare(`INSERT INTO feedback_uploads(id,tenant_id,request_key,original_name,mime,expected_size,staging_key,object_key,authorization_expires_at,expires_at,created_at)
      SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM feedback_uploads WHERE tenant_id=? AND created_at>?)<30
      AND (SELECT count(*) FROM feedback_uploads WHERE tenant_id=? AND feedback_id IS NULL AND expires_at>? AND deleted_at IS NULL)<9
      AND NOT EXISTS (SELECT 1 FROM account_security WHERE tenant_id=? AND (closed_at>0 OR closure_requested_at>0))
      ON CONFLICT(tenant_id,request_key) DO NOTHING`)
      .bind(id, tenant.id, requestKey, name, mime, input.size, `yingji/staging/${tenant.id}/feedback/${id}.${ext}`,
        `${feedbackObjectPrefix}${tenant.id}/${id}.${ext}`, stamp + 600, stamp + 600, stamp,
        tenant.id, stamp - 3600, tenant.id, stamp, tenant.id),
    env.DB.prepare("SELECT * FROM feedback_uploads WHERE tenant_id=? AND request_key=?").bind(tenant.id, requestKey),
  ]);
  const image = results[1].results[0] as unknown as FeedbackImage | undefined;
  if (!image) throw new ApiError(429, "FEEDBACK_UPLOAD_LIMITED", "图片上传较多，请稍后重试");
  requireValue(image.expected_size === input.size && image.mime === mime && image.original_name === name, "同一请求编号不能用于不同图片");
  if (image.status === "expired" || image.expires_at <= stamp || image.deleted_at !== null)
    throw new ApiError(410, "FEEDBACK_IMAGE_INVALID", "图片已过期，请重新添加");
  if (image.status === "complete") return {id: image.id, status: image.status, created: false};
  return {id: image.id, status: image.status, created: results[0].meta.changes === 1,
    upload: await uploadForm(env, {...image, expires_at: image.authorization_expires_at})};
}

export async function completeFeedbackImage(env: Env, tenant: Tenant, id: string) {
  const image = await env.DB.prepare("SELECT * FROM feedback_uploads WHERE id=? AND tenant_id=?").bind(id, tenant.id).first<FeedbackImage>();
  if (!image) throw new ApiError(404, "NOT_FOUND", "反馈图片不存在");
  const stamp = now();
  if (image.status === "expired" || image.expires_at <= stamp || image.deleted_at !== null)
    throw new ApiError(410, "FEEDBACK_IMAGE_INVALID", "图片已过期，请重新添加");
  if (image.status === "complete") return {id: image.id, status: image.status};
  const lease = randomToken();
  const claimed = await env.DB.prepare(`UPDATE feedback_uploads SET lease_token=?,lease_until=? WHERE id=? AND tenant_id=?
    AND status='reserved' AND expires_at>? AND authorization_expires_at>? AND (lease_until IS NULL OR lease_until<?)`)
    .bind(lease, stamp + 60, id, tenant.id, stamp, stamp, stamp).run();
  if (!claimed.meta.changes) throw new ApiError(409, "UPLOAD_BUSY", "图片正在确认，请稍后重试");
  try {
    await confirmAndPublish(env, image, "private,no-store,max-age=0");
    const saved = await env.DB.prepare(`UPDATE feedback_uploads SET status='complete',expires_at=?,lease_token=NULL,lease_until=NULL
      WHERE id=? AND tenant_id=? AND status='reserved' AND lease_token=? AND expires_at>?
      AND NOT EXISTS (SELECT 1 FROM account_security WHERE tenant_id=? AND (closed_at>0 OR closure_requested_at>0))`)
      .bind(now() + 86400, id, tenant.id, lease, now(), tenant.id).run();
    if (!saved.meta.changes) throw new ApiError(410, "FEEDBACK_IMAGE_INVALID", "图片状态已变化，请重新添加");
    return {id, status: "complete"};
  } finally {
    await env.DB.prepare("UPDATE feedback_uploads SET lease_token=NULL,lease_until=NULL WHERE id=? AND lease_token=?").bind(id, lease).run();
  }
}

export async function cleanupFeedbackImages(env: Env) {
  const stamp = now();
  let cursorExpiry = 0, cursorId = "";
  while (true) {
    const rows = await env.DB.prepare(`SELECT * FROM feedback_uploads WHERE deleted_at IS NULL AND expires_at<=?
      AND (lease_until IS NULL OR lease_until<?) AND (expires_at>? OR (expires_at=? AND id>?))
      ORDER BY expires_at,id LIMIT 50`).bind(stamp, stamp, cursorExpiry, cursorExpiry, cursorId).all<FeedbackImage>();
    for (const image of rows.results) {
      const ext = extensions[image.mime];
      if (image.staging_key !== `yingji/staging/${image.tenant_id}/feedback/${image.id}.${ext}` ||
          (image.object_key !== `${feedbackObjectPrefix}${image.tenant_id}/${image.id}.${ext}` &&
           image.object_key !== `yingji/published/${image.tenant_id}/feedback/${image.id}.${ext}`)) continue;
      const lease = randomToken(), claimAt = now();
      const claimed = await env.DB.prepare(`UPDATE feedback_uploads SET status='expired',lease_token=?,lease_until=? WHERE id=?
        AND deleted_at IS NULL AND expires_at<=? AND (lease_until IS NULL OR lease_until<?)`)
        .bind(lease, claimAt + 60, image.id, stamp, claimAt).run();
      if (!claimed.meta.changes) continue;
      try {
        await removeObject(env, image.staging_key);
        await removeObject(env, image.object_key);
        await env.DB.prepare("UPDATE feedback_uploads SET deleted_at=?,staging_deleted_at=?,lease_token=NULL,lease_until=NULL WHERE id=? AND lease_token=?")
          .bind(now(), now(), image.id, lease).run();
        observe(env, "info", "feedback.image.deleted", {imageId: image.id});
      } catch (error) {
        await env.DB.prepare("UPDATE feedback_uploads SET lease_token=NULL,lease_until=NULL WHERE id=? AND lease_token=?").bind(image.id, lease).run();
        observe(env, "warn", "feedback.image.cleanup.failed", {imageId: image.id, err: safeError(error)});
      }
    }
    if (rows.results.length < 50) break;
    const last = rows.results[rows.results.length - 1];
    cursorExpiry = last.expires_at; cursorId = last.id;
  }
  cursorId = "";
  while (true) {
    const staging = await env.DB.prepare(`SELECT id,staging_key FROM feedback_uploads WHERE status='complete'
      AND staging_deleted_at IS NULL AND deleted_at IS NULL AND created_at<=? AND id>?
      ORDER BY id LIMIT 30`).bind(stamp, cursorId).all<{id: string; staging_key: string}>();
    for (const image of staging.results) {
      try {
        await removeObject(env, image.staging_key);
        await env.DB.prepare("UPDATE feedback_uploads SET staging_deleted_at=? WHERE id=? AND status='complete'").bind(now(), image.id).run();
      } catch (error) {observe(env, "warn", "feedback.staging.cleanup.failed", {imageId: image.id, err: safeError(error)});}
    }
    if (staging.results.length < 30) break;
    cursorId = staging.results[staging.results.length - 1].id;
  }
}
