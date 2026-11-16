import {observe} from "./observation";
import {ApiError, type Env, type Tenant} from "./types";

interface HomeCode {imageBase64: string; contentType: string; path: string; envVersion: string;}
interface CachedToken {key: string; value: string; expiresAt: number;}

export function createWechatAccessTokenService(transport: typeof fetch = fetch) {
  let token: CachedToken | undefined;
  let pendingToken: {key: string; value: Promise<string>} | undefined;
  async function accessToken(env: Env, refresh = false): Promise<string> {
    const key = `${env.WECHAT_APP_ID}:${env.WECHAT_APP_SECRET}`;
    if (!refresh && token?.key === key && token.expiresAt > Date.now()) return token.value;
    if (pendingToken?.key === key) return pendingToken.value;
    const value = (async () => {
      const response = await (env.WECHAT_FETCH || transport)("https://api.weixin.qq.com/cgi-bin/stable_token", {
        method: "POST", headers: {"content-type": "application/json"}, redirect: "manual", signal: AbortSignal.timeout(8000),
        body: JSON.stringify({grant_type: "client_credential", appid: env.WECHAT_APP_ID, secret: env.WECHAT_APP_SECRET, force_refresh: refresh}),
      });
      const data = await response.json() as {access_token?: string; expires_in?: number; errcode?: number};
      if (!response.ok || !data.access_token || !(Number(data.expires_in) > 60)) {
        observe(env, "warn", "dependency.wechat.failed", {operation: "stable_token", wechatCode: data.errcode, statusCode: response.status});
        throw new ApiError(503, "WECHAT_CODE_UNAVAILABLE", "小程序码暂不可用，请稍后重试");
      }
      token = {key, value: data.access_token, expiresAt: Date.now() + (Number(data.expires_in) - 60) * 1000};
      return data.access_token;
    })();
    pendingToken = {key, value};
    try {return await value;} finally {if (pendingToken?.value === value) pendingToken = undefined;}
  }

  return accessToken;
}

function createCodeService(transport: typeof fetch, destination: "home" | "desktop" | "selection" | "work" | "membership") {
  const accessToken = createWechatAccessTokenService(transport);
  const images = new Map<string, {expiresAt: number; value: Promise<HomeCode>}>();

  async function generate(env: Env, path: string, envVersion: string, scene?: string): Promise<HomeCode> {
    const started = performance.now();
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const credential = await accessToken(env, attempt === 1);
        const response = await (env.WECHAT_FETCH || transport)((scene ? "https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=" : "https://api.weixin.qq.com/wxa/getwxacode?access_token=") + encodeURIComponent(credential), {
          method: "POST", headers: {"content-type": "application/json"}, redirect: "manual", signal: AbortSignal.timeout(8000),
          body: JSON.stringify(scene ? {page: destination === "selection" ? "packages/selection/customer" : "pages/desktop-login/index", scene, width: 430, env_version: envVersion, check_path: envVersion === "release"} : {path, width: 430, env_version: envVersion}),
        });
        const bytes = new Uint8Array(await response.arrayBuffer());
        const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
        const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value);
        if (response.ok && bytes.length <= 2 * 1024 ** 2 && (jpeg || png)) {
          let binary = "";
          for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
          observe(env, "info", "dependency.wechat.completed", {operation: "getwxacode", durationMs: Math.round(performance.now() - started), statusCode: response.status});
          return {imageBase64: btoa(binary), contentType: jpeg ? "image/jpeg" : "image/png", path, envVersion};
        }
        let code: number | undefined;
        try {code = (JSON.parse(new TextDecoder().decode(bytes)) as {errcode?: number}).errcode;} catch {}
        if (attempt === 0 && [40001, 40014, 42001].includes(code || 0)) continue;
        observe(env, "warn", "dependency.wechat.failed", {operation: "getwxacode", wechatCode: code, statusCode: response.status});
        throw new ApiError(503, code === 41030 ? "WECHAT_CODE_PAGE_UNAVAILABLE" : "WECHAT_CODE_UNAVAILABLE",
          code === 41030 ? "小程序码页面尚不可用，请发布对应版本后重试" : "小程序码暂不可用，请稍后重试");
      }
      throw new ApiError(503, "WECHAT_CODE_UNAVAILABLE", "小程序码暂不可用，请稍后重试");
    } catch (error) {
      if (error instanceof ApiError) throw error;
      // 上游URL含access_token，不记录原始网络异常或响应正文。
      observe(env, "error", "dependency.wechat.failed", {operation: "getwxacode", durationMs: Math.round(performance.now() - started), errorCode: "WECHAT_CODE_UNAVAILABLE"});
      throw new ApiError(503, "WECHAT_CODE_UNAVAILABLE", "小程序码暂不可用，请稍后重试");
    }
  }

  return async (env: Env, tenant: Pick<Tenant, "id">, workId?: string): Promise<HomeCode> => {
    if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET) throw new ApiError(503, "WECHAT_NOT_CONFIGURED", "小程序码服务尚未配置");
    const envVersion = env.WECHAT_CODE_ENV || "release";
    if (!["release", "trial", "develop"].includes(envVersion)) throw new ApiError(503, "WECHAT_NOT_CONFIGURED", "小程序码版本配置无效");
    if (destination === "work" && !/^[a-zA-Z0-9_-]{1,100}$/.test(workId || "")) throw new ApiError(400, "INVALID_WORK_ID", "作品编号无效");
    if (destination === "membership" && !/^[0-2]$/.test(workId || "")) throw new ApiError(400, "INVALID_MEMBERSHIP_PLAN", "会员套餐无效");
    const path = destination === "membership" ? `packages/membership/checkout?plan=${workId}&home=${encodeURIComponent(tenant.id)}` : destination === "work" ? `pages/detail/index?home=${encodeURIComponent(tenant.id)}&id=${encodeURIComponent(workId!)}&isShare=1` : destination === "selection" ? `packages/selection/customer?scene=${tenant.id}` : destination === "desktop" ? `pages/desktop-login/index?scene=${tenant.id}` : `pages/portfolio/index?home=${encodeURIComponent(tenant.id)}&isShare=1`;
    // 旧主页入口保留原长度约束，作品路径保留完整账号和作品编号。
    if (new TextEncoder().encode(path).length > (destination === "work" ? 1024 : 128)) throw new ApiError(400, "WECHAT_CODE_PATH_TOO_LONG", "页面地址过长，暂无法生成小程序码");
    const key = `${env.WECHAT_APP_ID}:${env.WECHAT_APP_SECRET}:${envVersion}:${path}`;
    const cached = images.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;
    images.delete(key);
    if (images.size >= 64) images.delete(images.keys().next().value!);
    const value = generate(env, path, envVersion, destination === "desktop" || destination === "selection" ? tenant.id : undefined);
    images.set(key, {expiresAt: Date.now() + 3600000, value});
    try {return await value;} catch (error) {if (images.get(key)?.value === value) images.delete(key); throw error;}
  };
}

export const createHomeCodeService = (transport: typeof fetch = fetch) => createCodeService(transport, "home");
export const createDesktopCodeService = (transport: typeof fetch = fetch) => createCodeService(transport, "desktop");
export const homeCode = createHomeCodeService();
export const desktopCode = createDesktopCodeService();
export const createWorkCodeService = (transport: typeof fetch = fetch) => createCodeService(transport, "work");
export const workCode = createWorkCodeService();

export const createSelectionCodeService = (transport: typeof fetch = fetch) => createCodeService(transport, "selection");
export const createMembershipCodeService = (transport: typeof fetch = fetch) => createCodeService(transport, "membership");
export const membershipCode = createMembershipCodeService();
