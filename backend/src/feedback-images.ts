import {
  confirmAndPublish,
  verifyPublishedObject,
  requireMedia,
  uploadForm,
} from "./cos";
import { randomToken } from "./crypto";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type Tenant,
} from "./types";

export interface FeedbackImage {
  id: string;
  tenant_id: string;
  request_key: string;
  original_name: string;
  mime: string;
  expected_size: number;
  staging_key: string;
  object_key: string;
  status: "reserved" | "complete";
  authorization_expires_at: number;
  expires_at: number;
  created_at: number;
  feedback_id: string | null;
  lease_token: string | null;
  lease_until: number | null;
  etag?: string;
}
const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const feedbackObjectPrefix = "yingji/published/_feedback/";
export const feedbackImageIdentity = (tenantId: string, id: string) =>
  `${tenantId}:${id}`;
export async function feedbackImage(env: Env, tenantId: string, id: string) {
  const image = await env.STATE.get<FeedbackImage>(
    "feedback-upload",
    feedbackImageIdentity(tenantId, id),
  );
  if (
    !image ||
    image.tenant_id !== tenantId ||
    image.id !== id ||
    image.expires_at <= now()
  )
    return null;
  return image;
}
export async function reserveFeedbackImage(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
) {
  requireMedia(env);
  requireValue(
    Object.keys(input).every((key) =>
      ["name", "mime", "size", "requestKey"].includes(key),
    ),
    "反馈图片字段无效",
  );
  const name = text(input.name, "文件名", 160),
    mime = text(input.mime, "图片类型", 80),
    requestKey = text(input.requestKey, "请求编号", 100);
  requireValue(/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey), "请求编号无效");
  requireValue(extensions[mime], "请选择JPG、PNG或WebP图片");
  requireValue(
    typeof input.size === "number" &&
      Number.isSafeInteger(input.size) &&
      input.size > 0 &&
      input.size <= 5 * 1024 ** 2,
    "每张反馈图片不能超过5MB",
  );
  const result = await env.DB.transaction(async (db) => {
    const account = await db
      .prepare(
        "SELECT id FROM tenants WHERE id=? AND status='active' FOR UPDATE",
      )
      .bind(tenant.id)
      .first();
    if (!account) throw new ApiError(401, "UNAUTHORIZED", "请重新登录");
    const identity = feedbackImageIdentity(tenant.id, requestKey),
      oldId = await env.STATE.get<string>("feedback-request", identity);
    if (oldId) {
      const image = await feedbackImage(env, tenant.id, oldId);
      if (!image)
        throw new ApiError(
          410,
          "FEEDBACK_IMAGE_INVALID",
          "图片已过期，请重新添加",
        );
      requireValue(
        image.expected_size === input.size &&
          image.mime === mime &&
          image.original_name === name,
        "同一请求编号不能用于不同图片",
      );
      return { image, created: false };
    }
    const previous =
        (await env.STATE.get<string[]>("feedback-index", tenant.id)) || [],
      active: string[] = [];
    for (const id of previous) {
      const image = await feedbackImage(env, tenant.id, id);
      if (!image || image.feedback_id) continue;
      const bound = await db
        .prepare(
          "SELECT 1 FROM feedbacks WHERE tenant_id=? AND images @> ?::jsonb LIMIT 1",
        )
        .bind(tenant.id, JSON.stringify([{ id }]))
        .first();
      if (!bound) active.push(id);
    }
    if (active.length >= 9)
      throw new ApiError(
        429,
        "FEEDBACK_UPLOAD_LIMITED",
        "图片上传较多，请稍后重试",
      );
    if (
      !(await env.STATE.slidingLimit("feedback-upload:" + tenant.id, 3600, 30))
    )
      throw new ApiError(
        429,
        "FEEDBACK_UPLOAD_LIMITED",
        "图片上传较多，请稍后重试",
      );
    const stamp = now(),
      id = crypto.randomUUID(),
      ext = extensions[mime];
    const image: FeedbackImage = {
      id,
      tenant_id: tenant.id,
      request_key: requestKey,
      original_name: name,
      mime,
      expected_size: input.size as number,
      staging_key: `yingji/staging/_feedback/${tenant.id}/${id}.${ext}`,
      object_key: `${feedbackObjectPrefix}${tenant.id}/${id}.${ext}`,
      status: "reserved",
      authorization_expires_at: stamp + 600,
      expires_at: stamp + 600,
      created_at: stamp,
      feedback_id: null,
      lease_token: null,
      lease_until: null,
    };
    await env.STATE.put(
      "feedback-upload",
      feedbackImageIdentity(tenant.id, id),
      image,
      86400,
    );
    await env.STATE.put("feedback-request", identity, id, 86400);
    await env.STATE.put("feedback-index", tenant.id, [...active, id], 86400);
    return { image, created: true };
  });
  const { image } = result;
  return {
    id: image.id,
    status: image.status,
    created: result.created,
    ...(image.status === "reserved"
      ? {
          upload: await uploadForm(env, {
            ...image,
            expires_at: image.authorization_expires_at,
          }),
        }
      : {}),
  };
}
export async function completeFeedbackImage(
  env: Env,
  tenant: Tenant,
  id: string,
) {
  const image = await feedbackImage(env, tenant.id, id);
  if (!image) {
    const bound = await env.DB.prepare(
      "SELECT 1 FROM feedbacks WHERE tenant_id=? AND images @> ?::jsonb LIMIT 1",
    )
      .bind(tenant.id, JSON.stringify([{ id }]))
      .first();
    if (bound) return { id, status: "complete" };
    throw new ApiError(410, "FEEDBACK_IMAGE_INVALID", "图片已过期，请重新添加");
  }
  if (image.status === "complete") return { id, status: image.status };
  if (image.authorization_expires_at <= now())
    throw new ApiError(410, "FEEDBACK_IMAGE_INVALID", "图片已过期，请重新添加");
  if (image.lease_until && image.lease_until > now())
    throw new ApiError(409, "UPLOAD_BUSY", "图片正在确认，请稍后重试");
  const identity = feedbackImageIdentity(tenant.id, id),
    lease = { ...image, lease_token: randomToken(), lease_until: now() + 60 };
  if (
    !(await env.STATE.compareAndSet("feedback-upload", identity, image, lease))
  )
    throw new ApiError(409, "UPLOAD_BUSY", "图片正在确认，请稍后重试");
  try {
    await confirmAndPublish(env, image, "private,no-store,max-age=0", true);
    const published = await verifyPublishedObject(env, image);
    if (!published)
      throw new ApiError(
        409,
        "UPLOAD_NOT_FOUND",
        "COS尚未收到文件，请上传后再确认",
      );
    const completed: FeedbackImage = {
      ...lease,
      status: "complete",
      expires_at: now() + 86400,
      lease_token: null,
      lease_until: null,
      etag: published.etag,
    };
    await env.DB.transaction(async (db) => {
      const active = await db
        .prepare(
          "SELECT id FROM tenants WHERE id=? AND status='active' FOR UPDATE",
        )
        .bind(tenant.id)
        .first();
      if (!active) throw new ApiError(401, "UNAUTHORIZED", "请重新登录");
      if (
        !(await env.STATE.compareAndSet(
          "feedback-upload",
          identity,
          lease,
          completed,
          86400,
        ))
      )
        throw new ApiError(409, "UPLOAD_BUSY", "图片状态已变化，请重试");
      const previous =
        (await env.STATE.get<string[]>("feedback-index", tenant.id)) || [];
      await env.STATE.put(
        "feedback-index",
        tenant.id,
        [...new Set([...previous, id])],
        86400,
      );
      await env.STATE.put(
        "feedback-request",
        feedbackImageIdentity(tenant.id, image.request_key),
        id,
        86400,
      );
    });
    return { id, status: "complete" };
  } catch (error) {
    await env.STATE.compareAndSet("feedback-upload", identity, lease, {
      ...image,
      lease_token: null,
      lease_until: null,
    }).catch(() => {});
    throw error;
  }
}
