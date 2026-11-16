import {
  feedbackImage,
  feedbackImageIdentity,
  type FeedbackImage,
} from "./feedback-images";
import { randomToken, sha } from "./crypto";
import { membershipHome } from "./membership";
import { routeName, safeText, observe } from "./observation";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type Tenant,
} from "./types";

function object(value: unknown, keys: string[]) {
  requireValue(
    value && typeof value === "object" && !Array.isArray(value),
    "诊断信息格式不正确",
  );
  const record = value as Record<string, unknown>;
  requireValue(
    Object.keys(record).every((key) => keys.includes(key)),
    "诊断信息包含不支持的字段",
  );
  return record;
}
function diagnosticText(value: unknown, maximum: number) {
  if (value === undefined) return "";
  const result = text(value, "诊断字段", maximum, false);
  return safeText(result).replace(/\b[a-f0-9]{32,}\b/gi, "[REDACTED]");
}
function integer(value: unknown, maximum: number) {
  requireValue(
    typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value >= 0 &&
      value <= maximum,
    "诊断数值无效",
  );
  return value;
}
function diagnostics(value: unknown) {
  const data = object(value, [
    "appVersion",
    "environment",
    "page",
    "device",
    "requests",
    "errors",
  ]);
  const deviceKeys = [
    "brand",
    "model",
    "system",
    "platform",
    "wechatVersion",
    "sdkVersion",
  ];
  const device = object(data.device, deviceKeys);
  const page = text(data.page, "页面", 180);
  requireValue(
    /^\/(pages|packages)\/[a-zA-Z0-9_/-]+$/.test(page),
    "反馈页面无效",
  );
  requireValue(
    Array.isArray(data.requests) && data.requests.length <= 20,
    "请求日志最多20条",
  );
  requireValue(
    Array.isArray(data.errors) && data.errors.length <= 5,
    "错误日志最多5条",
  );
  return {
    appVersion: diagnosticText(data.appVersion, 40),
    environment: diagnosticText(data.environment, 40),
    page,
    device: Object.fromEntries(
      deviceKeys.map((key) => [key, diagnosticText(device[key], 100)]),
    ),
    requests: data.requests.map((item) => {
      const row = object(item, [
        "time",
        "method",
        "path",
        "status",
        "durationMs",
        "requestId",
      ]);
      const method = text(row.method, "请求方式", 10),
        path = text(row.path, "请求路径", 180);
      requireValue(
        ["GET", "POST", "PATCH", "DELETE", "PUT", "OPTIONS"].includes(method),
        "请求方式无效",
      );
      requireValue(/^\/v1\/[a-zA-Z0-9_/:.-]+$/.test(path), "请求路径无效");
      requireValue(
        typeof row.requestId === "string" &&
          /^(?:[a-f0-9]{32})?$/.test(row.requestId),
        "请求追踪编号无效",
      );
      return {
        time: integer(row.time, Number.MAX_SAFE_INTEGER),
        method,
        path: routeName(path),
        status: integer(row.status, 599),
        durationMs: integer(row.durationMs, 3_600_000),
        requestId: row.requestId,
      };
    }),
    errors: data.errors.map((item) => {
      const row = object(item, ["time", "message"]);
      return {
        time: integer(row.time, Number.MAX_SAFE_INTEGER),
        message: diagnosticText(row.message, 240),
      };
    }),
  };
}
interface FeedbackRow {
  id: string;
  fingerprint: string;
  created_at: number;
}

export async function submitFeedback(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
) {
  requireValue(
    Object.keys(input).every((key) =>
      ["requestKey", "content", "imageIds", "diagnostics"].includes(key),
    ),
    "反馈字段无效",
  );
  const requestKey = text(input.requestKey, "提交编号", 100),
    content = text(input.content, "反馈内容", 1000, false);
  requireValue(/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey), "提交编号无效");
  requireValue(
    Array.isArray(input.imageIds) && input.imageIds.length <= 3,
    "最多添加3张图片",
  );
  const imageIds = input.imageIds;
  requireValue(
    imageIds.every(
      (id) =>
        typeof id === "string" &&
        /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id),
    ) && new Set(imageIds).size === imageIds.length,
    "图片编号无效",
  );
  requireValue(content.length || imageIds.length, "请填写反馈内容或添加图片");
  const detail = diagnostics(input.diagnostics),
    fingerprint = await sha(
      JSON.stringify({ content, imageIds, diagnostics: detail }),
    );
  const existing = await env.DB.prepare(
    "SELECT id,fingerprint,created_at FROM feedbacks WHERE tenant_id=? AND request_key=?",
  )
    .bind(tenant.id, requestKey)
    .first<FeedbackRow>();
  if (existing) {
    requireValue(
      existing.fingerprint === fingerprint,
      "同一提交编号不能用于不同反馈",
    );
    return { id: existing.id, createdAt: existing.created_at, duplicate: true };
  }
  const stamp = now(),
    id = randomToken().slice(0, 24),
    home = membershipHome(tenant),
    images: FeedbackImage[] = [];
  const outcome = await env.DB.transaction(async (db) => {
    const account = await db
      .prepare(
        "SELECT id FROM tenants WHERE id=? AND status='active' FOR UPDATE",
      )
      .bind(tenant.id)
      .first();
    if (!account) throw new ApiError(401, "UNAUTHORIZED", "请重新登录");
    const duplicate = await db
      .prepare(
        "SELECT id,fingerprint,created_at FROM feedbacks WHERE tenant_id=? AND request_key=?",
      )
      .bind(tenant.id, requestKey)
      .first<FeedbackRow>();
    if (duplicate) {
      requireValue(
        duplicate.fingerprint === fingerprint,
        "同一提交编号不能用于不同反馈",
      );
      return {
        id: duplicate.id,
        createdAt: duplicate.created_at,
        duplicate: true,
      };
    }
    const count = await db
      .prepare(
        "SELECT COUNT(*) total FROM feedbacks WHERE tenant_id=? AND created_at>?",
      )
      .bind(tenant.id, stamp - 3600)
      .first<number>("total");
    if (Number(count) >= 10)
      throw new ApiError(
        429,
        "FEEDBACK_RATE_LIMITED",
        "反馈提交较多，请一小时后重试",
      );
    for (const imageId of imageIds) {
      const image = await feedbackImage(env, tenant.id, String(imageId));
      if (
        !image ||
        image.status !== "complete" ||
        image.feedback_id ||
        !image.etag
      )
        throw new ApiError(
          409,
          "FEEDBACK_IMAGE_INVALID",
          "图片未上传成功或已失效，请重新添加",
        );
      const bound = await db
        .prepare(
          "SELECT 1 FROM feedbacks WHERE tenant_id=? AND images @> ?::jsonb LIMIT 1",
        )
        .bind(tenant.id, JSON.stringify([{ id: imageId }]))
        .first();
      if (bound)
        throw new ApiError(
          409,
          "FEEDBACK_IMAGE_INVALID",
          "图片已用于其他反馈，请重新添加",
        );
      images.push(image);
    }
    await db.query(
      `INSERT INTO feedbacks(id,tenant_id,request_key,fingerprint,content,images,diagnostics,account_snapshot,server_snapshot,created_at,updated_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
      [
        id,
        tenant.id,
        requestKey,
        fingerprint,
        content,
        JSON.stringify(
          images.map((image) => ({
            id: image.id,
            objectKey: image.object_key,
            mime: image.mime,
            size: image.expected_size,
            createdAt: image.created_at,
            etag: image.etag,
            requestKey: image.request_key,
          })),
        ),
        JSON.stringify(detail),
        JSON.stringify({
          name: home.name,
          plan: tenant.plan,
          memberStatus: home.memberStatus,
        }),
        JSON.stringify({
          requestId: env.OBS?.requestId || "",
          instanceId: env.OBS?.instanceId || "",
          version: env.OBS?.version || env.API_VERSION || "",
        }),
        stamp,
      ],
    );
    return { id, createdAt: stamp, duplicate: false };
  });
  await Promise.allSettled(
    images.map((image) =>
      env.STATE.compareAndSet(
        "feedback-upload",
        feedbackImageIdentity(tenant.id, image.id),
        image,
        { ...image, feedback_id: outcome.id },
      ),
    ),
  );
  observe(env, "info", "feedback.received", {
    tenantId: tenant.id,
    feedbackId: outcome.id,
    imageCount: images.length,
  });
  return outcome;
}
