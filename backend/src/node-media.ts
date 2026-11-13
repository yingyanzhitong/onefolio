import {authenticateSession} from "./auth-store";
import {createHash, createHmac} from "node:crypto";
import type {Env} from "./types";

export async function signMediaResponse(data: unknown, path: string, bearer: string, env: Env, cdnConfigured: boolean) {
  const guideResponse = ["/v1/public/guide", "/v1/me/work-display"].includes(path.split("?")[0]);
  const adminResponse = /^\/v1\/admin\/accounts(?:\/[a-zA-Z0-9_-]{1,80})?$/.test(path.split("?")[0]);
  const collaborationResponse = /^\/v1\/me\/collaboration(?:\/workspaces)?$/.test(path.split("?")[0])
    || /^\/v1\/collaboration\/invitations\/[a-f0-9]{64}$/.test(path.split("?")[0]);
  if ((!guideResponse && !adminResponse && !collaborationResponse && cdnConfigured) || !env.COS_SECRET_ID || !env.COS_SECRET_KEY) return data;
  const origin = `https://${env.COS_BUCKET}.cos.${env.COS_REGION}.myqcloud.com`;
  if (!JSON.stringify(data).includes(origin + "/yingji/published/")) return data;
  const guidePrefix = `${origin}/yingji/published/_guide/20261110/`;
  const object = data as {home?: {id?: string}};
  let homeId = object.home?.id || path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1]
    || path.match(/^\/v1\/me\/work-access\/([a-zA-Z0-9_-]{1,80})\//)?.[1]
    || path.match(/^\/v1\/me\/likes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1];
  const token = bearer.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!homeId && token && !adminResponse && !collaborationResponse) {
    const owner=await authenticateSession(env.DB,createHash("sha256").update(token).digest("hex"));
    homeId=owner?.selected_workspace_id || owner?.id;
  }
  if ((!homeId || !/^[a-zA-Z0-9_-]{1,80}$/.test(homeId)) && !guideResponse && !adminResponse && !collaborationResponse) return data;
  const visitorAvatars = ["/v1/me/visitors", "/v1/me/visitor-blocks"].includes(path.split("?")[0]);
  const prefix = homeId ? `${origin}/yingji/published/${homeId}/` : null, cache = new Map<string, string>();
  return JSON.parse(JSON.stringify(data, function(this: {id?: unknown; ownerId?: unknown}, _key, value) {
    if (typeof value !== "string") return value;
    // 这两个鉴权接口返回已关联访客的头像，头像属于访客自己的发布目录。
    const visitorAvatar = visitorAvatars && _key === "avatarUrl" && value.startsWith(`${origin}/yingji/published/`);
    const adminAvatar = _key === "avatarUrl" && typeof this.id === "string" &&
      /^[a-zA-Z0-9_-]{1,80}$/.test(this.id) && value.startsWith(`${origin}/yingji/published/${this.id}/`);
    const avatarOwner = this.id || this.ownerId;
    const collaborationAvatar = _key === "logo" && typeof avatarOwner === "string" &&
      /^[a-zA-Z0-9_-]{1,80}$/.test(avatarOwner) && value.startsWith(`${origin}/yingji/published/${avatarOwner}/`);
    const permitted = collaborationResponse ? collaborationAvatar : adminResponse ? adminAvatar :
      Boolean(prefix && value.startsWith(prefix)) || (guideResponse && value.startsWith(guidePrefix)) || visitorAvatar;
    if (!permitted) return value;
    if (cache.has(value)) return cache.get(value);
    const url = new URL(value);
    if (adminResponse && !url.pathname.startsWith(`/yingji/published/${this.id}/`)) return value;
    if (collaborationResponse && !url.pathname.startsWith(`/yingji/published/${avatarOwner}/`)) return value;
    const now = Math.floor(Date.now()/1000), time = `${now-30};${now+3600}`;
    const sk = createHmac("sha1", env.COS_SECRET_KEY!).update(time).digest("hex");
    const canonical = `get\n${url.pathname}\n\nhost=${encodeURIComponent(url.host)}\n`;
    const signature = createHmac("sha1", sk).update(`sha1\n${time}\n${createHash("sha1").update(canonical).digest("hex")}\n`).digest("hex");
    for (const [name, content] of Object.entries({"q-sign-algorithm":"sha1", "q-ak":env.COS_SECRET_ID!, "q-sign-time":time, "q-key-time":time,
      "q-header-list":"host", "q-url-param-list":"", "q-signature":signature})) url.searchParams.set(name, content);
    cache.set(value, url.href); return url.href;
  }));
}
