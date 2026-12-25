import {authenticateSession} from "./auth-store";
import {createHash, createHmac} from "node:crypto";
import type {Env} from "./types";
import {SYSTEM_ASSET_PREFIX} from "./system-assets";

export async function signMediaResponse(data: unknown, path: string, bearer: string, env: Env, cdnConfigured: boolean) {
  const guideResponse = ["/v1/public/guide", "/v1/me/work-display"].includes(path.split("?")[0]);
  const adminResponse = /^\/v1\/admin\/(?:accounts(?:\/[a-zA-Z0-9_-]{1,80})?|payments|referrals|feedback)$/.test(path.split("?")[0]);
  const collaborationResponse = /^\/v1\/me\/collaboration(?:\/workspaces)?$/.test(path.split("?")[0])
    || /^\/v1\/collaboration\/invitations\/[a-f0-9]{64}$/.test(path.split("?")[0]);
  const followAvatars = path.split("?")[0] === "/v1/me/follows";
  const signCdn = cdnConfigured && Boolean(env.CDN_AUTH_KEY);
  if ((!guideResponse && !adminResponse && !collaborationResponse && !followAvatars && cdnConfigured && !signCdn) ||
    (!signCdn && (!env.COS_SECRET_ID || !env.COS_SECRET_KEY))) return data;
  const origin = `https://${env.COS_BUCKET}.cos.${env.COS_REGION}.myqcloud.com`;
  const origins = signCdn ? [origin, env.CDN_BASE_URL.replace(/\/$/, "")] : [origin];
  const content = JSON.stringify(data);
  if (!origins.some(base => content.includes(base + "/yingji/published/"))) return data;
  // 从旧系统公有 COS 导入的共享素材保持原有可见范围，仍通过 CDN 短时鉴权访问。
  const legacyPrefix = "/yingji/published/_legacy/";
  const legacyResponse = signCdn && origins.some(base => content.includes(base + legacyPrefix));
  const systemResponse = signCdn && origins.some(base => content.includes(base + SYSTEM_ASSET_PREFIX));
  const object = data as {home?: {id?: string}};
  let homeId = object.home?.id || path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1]
    || path.match(/^\/v1\/me\/work-access\/([a-zA-Z0-9_-]{1,80})\//)?.[1]
    || path.match(/^\/v1\/me\/likes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1];
  const token = bearer.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!homeId && token && !adminResponse && !collaborationResponse && !followAvatars) {
    const owner=await authenticateSession(env.DB,createHash("sha256").update(token).digest("hex"));
    homeId=owner?.selected_workspace_id || owner?.id;
  }
  if ((!homeId || !/^[a-zA-Z0-9_-]{1,80}$/.test(homeId)) && !guideResponse && !adminResponse && !collaborationResponse && !followAvatars && !legacyResponse && !systemResponse) return data;
  const visitorAvatars = ["/v1/me/visitors", "/v1/me/visitor-blocks"].includes(path.split("?")[0]);
  // Resolve readiness once per response. Keep the original URL as the saved media identity.
  const ready = new Set<string>();
  if (signCdn && homeId && env.DB) {
    const keys = new Set<string>();
    for (const [key] of content.matchAll(/yingji\/published\/[\w-]+\/[a-f0-9-]{36}\.(?:jpg|png|webp)/g))
      if (key.startsWith(`yingji/published/${homeId}/`)) keys.add(key);
    if (keys.size) {
      const rows = await env.DB.query<{object_key: string}>(
        `SELECT object_key FROM uploads WHERE tenant_id=$1 AND object_key=ANY($2::text[])
         AND status='complete' AND released_at IS NULL AND preview_ready_at IS NOT NULL`, [homeId, [...keys]]);
      for (const row of rows.results) ready.add(row.object_key);
    }
  }
  const cache = new Map<string, string>();
  return JSON.parse(JSON.stringify(data, function(this: {id?: unknown; ownerId?: unknown}, _key, value) {
    if (typeof value !== "string") return value;
    const source = origins.find(base => value.startsWith(base + "/yingji/published/"));
    if (!source) return value;
    const url = new URL(value);
    const prefix = homeId ? `/yingji/published/${homeId}/` : null;
    // 这两个鉴权接口返回已关联访客的头像，头像属于访客自己的发布目录。
    const visitorAvatar = visitorAvatars && _key === "avatarUrl" && url.pathname.startsWith("/yingji/published/");
    const followAvatar = followAvatars && _key === "avatarUrl" && typeof this.id === "string" &&
      /^[a-zA-Z0-9_-]{1,80}$/.test(this.id) && url.pathname.startsWith(`/yingji/published/${this.id}/`);
    const adminRow = this as {accountId?: unknown; inviterId?: unknown; inviteeId?: unknown};
    const adminOwner = _key === "inviterAvatarUrl" ? adminRow.inviterId
      : _key === "inviteeAvatarUrl" ? adminRow.inviteeId : adminRow.accountId || this.id;
    const adminAvatar = ["avatarUrl", "inviterAvatarUrl", "inviteeAvatarUrl"].includes(_key) && typeof adminOwner === "string" &&
      /^[a-zA-Z0-9_-]{1,80}$/.test(adminOwner) && value.startsWith(`${source}/yingji/published/${adminOwner}/`) && url.pathname.startsWith(`/yingji/published/${adminOwner}/`);
    const avatarOwner = this.id || this.ownerId;
    const collaborationAvatar = _key === "logo" && typeof avatarOwner === "string" &&
      /^[a-zA-Z0-9_-]{1,80}$/.test(avatarOwner) && value.startsWith(`${source}/yingji/published/${avatarOwner}/`) && url.pathname.startsWith(`/yingji/published/${avatarOwner}/`);
    const permitted = (systemResponse && value.startsWith(source + SYSTEM_ASSET_PREFIX) && url.pathname.startsWith(SYSTEM_ASSET_PREFIX)) ||
      (legacyResponse && value.startsWith(source + legacyPrefix) && url.pathname.startsWith(legacyPrefix)) ||
      (collaborationResponse ? collaborationAvatar : adminResponse ? adminAvatar :
      Boolean(prefix && value.startsWith(source + prefix) && url.pathname.startsWith(prefix)) ||
      (guideResponse && url.pathname.startsWith("/yingji/published/_guide/20261110/")) || visitorAvatar || followAvatar);
    if (!permitted) return value;
    if (cache.has(value)) return cache.get(value);
    if (signCdn) {
      const timestamp = String(Math.floor(Date.now()/1000));
      const query = url.search.slice(1).split("&").filter(part => part && !/^(?:q-[^=]+|sign|t|of_thumb|of_preview)=/i.test(part)).join("&");
      const sign = (suffix: string) => createHash("md5").update(env.CDN_AUTH_KEY! + url.pathname + suffix + timestamp).digest("hex");
      const variants = ready.has(url.pathname.slice(1))
        ? `&of_thumb=${sign(".thumb.jpg")}&of_preview=${sign(".preview.jpg")}` : "";
      const signed = `${env.CDN_BASE_URL.replace(/\/$/, "")}${url.pathname}?${query ? query + "&" : ""}sign=${sign("")}&t=${timestamp}${variants}${url.hash}`;
      cache.set(value, signed); return signed;
    }
    const now = Math.floor(Date.now()/1000), time = `${now-30};${now+3600}`;
    const sk = createHmac("sha1", env.COS_SECRET_KEY!).update(time).digest("hex");
    const canonical = `get\n${url.pathname}\n\nhost=${encodeURIComponent(url.host)}\n`;
    const signature = createHmac("sha1", sk).update(`sha1\n${time}\n${createHash("sha1").update(canonical).digest("hex")}\n`).digest("hex");
    for (const [name, content] of Object.entries({"q-sign-algorithm":"sha1", "q-ak":env.COS_SECRET_ID!, "q-sign-time":time, "q-key-time":time,
      "q-header-list":"host", "q-url-param-list":"", "q-signature":signature})) url.searchParams.set(name, content);
    cache.set(value, url.href); return url.href;
  }));
}
