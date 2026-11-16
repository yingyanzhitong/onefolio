import { createSession } from "./auth-store";
import { encodeHome } from "./domain-codec";
import { randomToken, sha } from "./crypto";
import { observe } from "./observation";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type HomePage,
} from "./types";
import { registrationReferral } from "./referrals";

function emptyHome(id: string): HomePage {
  return {
    id,
    name: "我的主页",
    synopsis: "",
    logo: "",
    covers: [],
    coverVideo: "",
    videoUrl: "",
    phone: "",
    wechat: "",
    qrCode: "",
    address: "",
    latitude: null,
    longitude: null,
    templateId: 2,
    categories: [],
    works: [],
    services: [],
    showWorkNames: true,
    workTitle: "作品展示",
    serviceTitle: "服务套餐",
    memberStatus: 0,
  };
}

export async function exchangeWechatSession(
  env: Env,
  code: string,
  transport: typeof fetch = env.WECHAT_FETCH || fetch,
) {
  if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET)
    throw new ApiError(503, "WECHAT_NOT_CONFIGURED", "微信登录服务尚未配置");
  const url = new URL("https://api.weixin.qq.com/sns/jscode2session");
  url.search = new URLSearchParams({
    appid: env.WECHAT_APP_ID,
    secret: env.WECHAT_APP_SECRET,
    js_code: code,
    grant_type: "authorization_code",
  }).toString();
  const started = performance.now();
  let response: Response, result: { openid?: string; session_key?: string; errcode?: number };
  try {
    response = await transport(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    result = (await response.json()) as typeof result;
  } catch (err) {
    observe(env, "error", "dependency.wechat.failed", {
      operation: "code2session",
      durationMs: Math.round(performance.now() - started),
      errorCode: "WECHAT_UNAVAILABLE",
      err,
    });
    throw new ApiError(
      503,
      "WECHAT_UNAVAILABLE",
      "微信登录服务暂不可用，请稍后重试",
    );
  }
  if (
    !response.ok ||
    result.errcode ||
    typeof result.openid !== "string" ||
    !result.openid ||
    result.openid.length > 128
  ) {
    observe(env, "warn", "dependency.wechat.failed", {
      operation: "code2session",
      durationMs: Math.round(performance.now() - started),
      statusCode: response.status,
      wechatCode: result.errcode,
    });
    if (result.errcode === 40029 || result.errcode === 40163)
      throw new ApiError(
        401,
        "WECHAT_CODE_EXPIRED",
        "微信登录凭证已失效，请重新登录",
      );
    throw new ApiError(
      503,
      "WECHAT_LOGIN_FAILED",
      "微信登录暂不可用，请检查服务端配置后重试",
    );
  }
  observe(env, "info", "dependency.wechat.completed", {
    operation: "code2session",
    durationMs: Math.round(performance.now() - started),
    statusCode: response.status,
  });
  return {openid: result.openid, session_key: result.session_key};
}

export async function exchangeWechatCode(env: Env, code: string, transport: typeof fetch = env.WECHAT_FETCH || fetch) {
  return (await exchangeWechatSession(env, code, transport)).openid;
}

export async function wechatLogin(
  request: Request,
  env: Env,
  input: Record<string, unknown>,
  transport: typeof fetch = env.WECHAT_FETCH || fetch,
) {
  if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET)
    throw new ApiError(
      503,
      "WECHAT_NOT_CONFIGURED",
      !env.WECHAT_APP_ID
        ? "微信登录服务尚未配置AppID"
        : "微信登录服务尚未配置AppSecret",
    );
  requireValue(
    Object.keys(input).every((key) =>
      ["code", "agreementAccepted", "phoneCode", "inviteCode"].includes(key),
    ),
    "登录字段无效",
  );
  requireValue(
    input.inviteCode === undefined ||
      (typeof input.inviteCode === "string" &&
        /^[a-f0-9]{24}$/.test(input.inviteCode)),
    "邀请码无效",
  );
  requireValue(input.agreementAccepted === true, "请勾选用户协议");
  const code = text(input.code, "微信登录凭证", 256);
  if (input.phoneCode !== undefined)
    throw new ApiError(
      503,
      "WECHAT_PHONE_NOT_CONFIGURED",
      "微信手机号授权尚未接通，请使用微信登录",
    );
  const key =
    "wechat-ip:" + (await sha(request.headers.get("x-client-ip") || "local"));
  if ((await env.STATE.rateLimit([key], 300))[0] > 60)
    throw new ApiError(429, "LOGIN_RATE_LIMITED", "操作频繁，请稍后重试");
  const openId = await exchangeWechatCode(env, code, transport),
    appId = env.WECHAT_APP_ID;
  const id = "wx_" + (await sha(appId + ":" + openId)),
    token = randomToken(),
    expiresAt = now() + 7 * 86400;
  const owner = await env.DB.transaction(async (db) => {
    const created = await db.query(
      `INSERT INTO tenants(id,plan,quota_bytes,wechat_app_id,wechat_open_id,member_status)
      VALUES($1,'basic',$2,$3,$4,0) ON CONFLICT DO NOTHING RETURNING id`,
      [id, 20 * 1024 ** 3, appId, openId],
    );
    const account = await db
      .prepare(
        "SELECT id FROM tenants WHERE wechat_app_id=? AND wechat_open_id=? FOR UPDATE",
      )
      .bind(appId, openId)
      .first<{ id: string }>();
    if (!account)
      throw new ApiError(503, "WECHAT_SESSION_FAILED", "登录失败，请稍后重试");
    if (created.meta.changes) {
      const settings = encodeHome(emptyHome(account.id), 0).settings;
      await db.query(
        `INSERT INTO home_settings(tenant_id,profile,appearance,categories,navigation,hero_media)
        VALUES($1,$2,$3,$4,$5,$6)`,
        [
          account.id,
          JSON.stringify(settings.profile),
          JSON.stringify(settings.appearance),
          JSON.stringify(settings.categories),
          JSON.stringify(settings.navigation),
          JSON.stringify(settings.hero_media),
        ],
      );
      if (input.inviteCode)
        await registrationReferral(
          { ...env, DB: db },
          account.id,
          input.inviteCode as string,
        );
    }
    await createSession(db, account.id, await sha(token), expiresAt, {
      recoverClosing: true,
    });
    return account.id;
  });
  return { token, expiresAt, homeId: owner };
}
