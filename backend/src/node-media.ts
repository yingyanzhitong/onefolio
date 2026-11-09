import {createHash, createHmac} from "node:crypto";
import type {Env} from "./types";

export async function signMediaResponse(data: unknown, path: string, bearer: string, env: Env, cdnConfigured: boolean) {
  if (cdnConfigured || !env.COS_SECRET_ID || !env.COS_SECRET_KEY) return data;
  const origin = `https://${env.COS_BUCKET}.cos.${env.COS_REGION}.myqcloud.com`;
  if (!JSON.stringify(data).includes(origin + "/yingji/published/")) return data;
  const object = data as {home?: {id?: string}};
  let homeId = object.home?.id || path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1]
    || path.match(/^\/v1\/me\/work-access\/([a-zA-Z0-9_-]{1,80})\//)?.[1]
    || path.match(/^\/v1\/me\/likes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1];
  const token = bearer.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!homeId && token) {
    const owner = await env.DB.prepare("SELECT tenant_id FROM sessions WHERE token_hash=? AND expires_at>?")
      .bind(createHash("sha256").update(token).digest("hex"), Math.floor(Date.now()/1000)).first<{tenant_id: string}>();
    homeId = owner?.tenant_id;
  }
  if (!homeId || !/^[a-zA-Z0-9_-]{1,80}$/.test(homeId)) return data;
  const visitorAvatars = ["/v1/me/visitors", "/v1/me/visitor-blocks"].includes(path.split("?")[0]);
  const prefix = `${origin}/yingji/published/${homeId}/`, cache = new Map<string, string>();
  return JSON.parse(JSON.stringify(data, (_key, value) => {
    if (typeof value !== "string") return value;
    // 这两个鉴权接口返回已关联访客的头像，头像属于访客自己的发布目录。
    const visitorAvatar = visitorAvatars && _key === "avatarUrl" && value.startsWith(`${origin}/yingji/published/`);
    if (!value.startsWith(prefix) && !visitorAvatar) return value;
    if (cache.has(value)) return cache.get(value);
    const url = new URL(value), now = Math.floor(Date.now()/1000), time = `${now-30};${now+3600}`;
    const sk = createHmac("sha1", env.COS_SECRET_KEY!).update(time).digest("hex");
    const canonical = `get\n${url.pathname}\n\nhost=${encodeURIComponent(url.host)}\n`;
    const signature = createHmac("sha1", sk).update(`sha1\n${time}\n${createHash("sha1").update(canonical).digest("hex")}\n`).digest("hex");
    for (const [name, content] of Object.entries({"q-sign-algorithm":"sha1", "q-ak":env.COS_SECRET_ID!, "q-sign-time":time, "q-key-time":time,
      "q-header-list":"host", "q-url-param-list":"", "q-signature":signature})) url.searchParams.set(name, content);
    cache.set(value, url.href); return url.href;
  }));
}
