import { hmac, sha } from "./crypto";
import { ApiError, now, type Env, type Upload } from "./types";
import {observe} from "./observation";
export function mediaConfigured(env: Env) {
  return Boolean(
    env.COS_SECRET_ID &&
      env.COS_SECRET_KEY &&
      /^[a-z0-9-]+-\d+$/.test(env.COS_BUCKET) &&
      /^ap-[a-z0-9-]+$/.test(env.COS_REGION) &&
      (env.APP_ENV === "local"
        ? /^http:\/\/127\.0\.0\.1:\d+$/.test(env.CDN_BASE_URL)
        : /^https:\/\/[^/]+\/?$/.test(env.CDN_BASE_URL)),
  );
}
export function requireMedia(env: Env) {
  if (!mediaConfigured(env))
    throw new ApiError(
      503,
      "MEDIA_NOT_CONFIGURED",
      "COS及腾讯CDN尚未配置，暂时不能上传",
    );
}
const origin = (env: Env) =>
  `https://${env.COS_BUCKET}.cos.${env.COS_REGION}.myqcloud.com`;
const encodeKey = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");
export function mediaUrl(env: Env, key: string) {
  return `${env.CDN_BASE_URL.replace(/\/$/, "")}/${encodeKey(key)}`;
}
export async function uploadForm(env: Env, upload: Pick<Upload, "id" | "mime" | "expected_size" | "staging_key" | "expires_at">) {
  requireMedia(env);
  const keyTime = `${now() - 30};${upload.expires_at}`;
  const policy = JSON.stringify({
    expiration: new Date(upload.expires_at * 1000).toISOString(),
    conditions: [
      { bucket: env.COS_BUCKET },
      { key: upload.staging_key },
      { "Content-Type": upload.mime },
      { "x-cos-meta-upload-id": upload.id },
      { "x-cos-forbid-overwrite": "true" },
      { success_action_status: "204" },
      { "q-sign-algorithm": "sha1" },
      { "q-ak": env.COS_SECRET_ID },
      { "q-sign-time": keyTime },
      ["content-length-range", upload.expected_size, upload.expected_size],
    ],
  });
  const signKey = await hmac(env.COS_SECRET_KEY!, keyTime);
  return {
    url:
      env.APP_ENV === "local" &&
      /^http:\/\/127\.0\.0\.1:\d+\/__mock_upload$/.test(
        env.LOCAL_UPLOAD_URL || "",
      )
        ? env.LOCAL_UPLOAD_URL!
        : origin(env),
    name: "file",
    formData: {
      key: upload.staging_key,
      "Content-Type": upload.mime,
      "x-cos-meta-upload-id": upload.id,
      "x-cos-forbid-overwrite": "true",
      success_action_status: "204",
      policy: btoa(policy),
      "q-sign-algorithm": "sha1",
      "q-ak": env.COS_SECRET_ID!,
      "q-key-time": keyTime,
      "q-signature": await hmac(signKey, await sha(policy, "SHA-1")),
    },
  };
}
export async function signedCosHeaders(env: Pick<Env, "COS_SECRET_ID" | "COS_SECRET_KEY">, url: URL,
  method: string, extra: Record<string, string> = {}) {
  const headers: Record<string, string> = { host: url.host, ...extra };
  const names = Object.keys(headers).sort();
  const encoded = (s: string) =>
    encodeURIComponent(s).replace(
      /[!'()*]/g,
      (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
    );
  const headerString = names
    .map((k) => `${encoded(k)}=${encoded(headers[k])}`)
    .join("&");
  const parameters = [...url.searchParams].map(([key, value]) => [key.toLowerCase(), value]).sort(([a], [b]) => a.localeCompare(b));
  const queryString = parameters.map(([key, value]) => `${encoded(key)}=${encoded(value)}`).join("&");
  const httpString = `${method.toLowerCase()}\n${url.pathname}\n${queryString}\n${headerString}\n`;
  const keyTime = `${now() - 30};${now() + 300}`;
  const signKey = await hmac(env.COS_SECRET_KEY!, keyTime);
  const signature = await hmac(
    signKey,
    `sha1\n${keyTime}\n${await sha(httpString, "SHA-1")}\n`,
  );
  headers.authorization = `q-sign-algorithm=sha1&q-ak=${env.COS_SECRET_ID}&q-sign-time=${keyTime}&q-key-time=${keyTime}&q-header-list=${names.join(";")}&q-url-param-list=${parameters.map(([key]) => key).join(";")}&q-signature=${signature}`;
  return headers;
}
export async function signedRequest(
  env: Env,
  key: string,
  method: string,
  extra: Record<string, string> = {},
  body?: Uint8Array<ArrayBuffer>,
) {
  requireMedia(env);
  const url = new URL(`${origin(env)}/${encodeKey(key)}`);
  const headers = await signedCosHeaders(env, url, method, extra);
  const started = performance.now();
  const operation = method === "GET" ? "preview-read" : body ? "preview-write" : method === "HEAD" ? "verify" : method === "PUT" ? "publish-copy" : "delete";
  try {
  const response = await (env.COS_FETCH || fetch)(url, {
    method,
    headers,
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(method === "GET" ? 60000 : 10000),
  });
  observe(env, response.status >= 500 ? "error" : response.status >= 400 ? "warn" : "info", "dependency.cos.completed", {
    dependency: "cos", operation, statusCode: response.status, durationMs: Math.round(performance.now()-started),
    upstreamRequestId: response.headers.get("x-cos-request-id"), ...(response.ok ? {} : {errorCode: `COS_HTTP_${response.status}`}),
  });
  return response;
  } catch (err) {
    observe(env, "error", "dependency.cos.failed", {dependency: "cos", operation, durationMs: Math.round(performance.now()-started), errorCode: "COS_REQUEST_FAILED", err});
    throw err;
  }
}
export async function verifyPublishedObject(env: Env, upload: Pick<Upload,"id"|"mime"|"expected_size"|"object_key">) {
  const response=await signedRequest(env,upload.object_key,"HEAD");
  if(response.status===404) return null;
  if(!response.ok) throw new ApiError(502,"COS_VERIFY_FAILED","COS文件校验失败");
  const etag=response.headers.get("etag");
  if(Number(response.headers.get("content-length"))!==upload.expected_size || response.headers.get("content-type")?.split(';')[0]!==upload.mime
    || response.headers.get("x-cos-meta-upload-id")!==upload.id || !etag) throw new ApiError(409,"MEDIA_MISMATCH","文件大小或类型与上传授权不符");
  return {etag,url:mediaUrl(env,upload.object_key)};
}
export async function confirmAndPublish(env: Env, upload: Pick<Upload, "id" | "mime" | "expected_size" | "staging_key" | "object_key">, cacheControl = "public,max-age=31536000,immutable", immutable = false) {
  if(immutable) {
    const existing=await verifyPublishedObject(env,upload);
    if(existing) return existing.url;
  }
  const head = await signedRequest(env, upload.staging_key, "HEAD");
  if (head.status === 404)
    throw new ApiError(
      409,
      "UPLOAD_NOT_FOUND",
      "COS尚未收到文件，请上传后再确认",
    );
  if (!head.ok) throw new ApiError(502, "COS_VERIFY_FAILED", "COS文件校验失败");
  const size = Number(head.headers.get("content-length"));
  const mime = head.headers.get("content-type")?.split(";")[0];
  if (
    size !== upload.expected_size ||
    mime !== upload.mime ||
    head.headers.get("x-cos-meta-upload-id") !== upload.id
  ) {
    throw new ApiError(409, "MEDIA_MISMATCH", "文件大小或类型与上传授权不符");
  }
  const etag = head.headers.get("etag");
  if (!etag)
    throw new ApiError(502, "COS_VERIFY_FAILED", "COS未返回文件校验标识");
  const copy = await signedRequest(env, upload.object_key, "PUT", {
    "x-cos-copy-source": `${new URL(origin(env)).host}/${encodeKey(upload.staging_key)}`,
    "x-cos-copy-source-if-match": etag,
    "x-cos-metadata-directive": "Replaced",
    "x-cos-meta-upload-id": upload.id,
    "content-type": upload.mime,
    "cache-control": cacheControl,
    ...(immutable ? {"x-cos-forbid-overwrite":"true"} : {}),
  });
  const xml = await copy.text();
  if(immutable && [409,412].includes(copy.status)) {
    const existing=await verifyPublishedObject(env,upload);
    if(existing) return existing.url;
  }
  if (!copy.ok || !xml.includes("<CopyObjectResult") || xml.includes("<Error>"))
    throw new ApiError(
      502,
      "COS_PUBLISH_FAILED",
      "COS发布复制失败，可重试确认",
    );
  return mediaUrl(env, upload.object_key);
}
export async function removeObject(env: Env, key: string) {
  const result = await signedRequest(env, key, "DELETE");
  if (!result.ok && result.status !== 404)
    throw new ApiError(502, "COS_CLEANUP_FAILED", "COS暂时无法清理对象");
}
