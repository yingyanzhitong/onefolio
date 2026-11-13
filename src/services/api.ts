import Taro from "@tarojs/taro";
import {recordRequest, setDiagnosticAccount} from "./diagnostics";
import {pendingInvitation, clearInvitation} from "./invitation-context";
import type { HomePage } from "../types/home";
const serverApiBaseUrl = process.env.TARO_APP_API_BASE_URL || "";
const localApiBaseUrl = process.env.TARO_APP_LOCAL_API_BASE_URL || "";
// 同一份本地调试包扫码到手机后，也必须使用手机可访问的服务器地址。
export const API_BASE_URL = localApiBaseUrl && Taro.getDeviceInfo().platform === "devtools"
  ? localApiBaseUrl : serverApiBaseUrl;
let httpDebugReady: Promise<unknown> | undefined;
export class ApiRequestError extends Error {
  constructor(message: string, public requestId: string, public statusCode: number, public errorCode?: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}
export interface Session {
  actorHomeId?: string;
  token: string;
  expiresAt: number;
  homeId: string;
  mobile?: string;
}
export interface Account {
  workspace?: {ownerId: string; actorId: string; permission: "owner" | "full" | "limited"};
  role?: "user" | "admin";
  published?: boolean;
  homePageCompletion?: number;
  home: HomePage;
  version: number;
  plan: string;
  quota: { totalBytes: number; usedBytes: number; reservedBytes: number };
  capabilities: {
    mediaConfigured: boolean;
    localMock?: boolean;
    localCos?: boolean;
    imageMaxBytes: number;
    workImageMaxBytes?: number;
    workImageMaxCount?: number;
    videoMaxBytes: number;
    introductionVideoMaxBytes?: number;
    homeVideoMaxBytes?: number;
  };
}
export function session(): Session | null {
  const value = Taro.getStorageSync("yingji.session") as Session;
  return value?.token && value.expiresAt > Date.now() / 1000 ? value : null;
}
const dataVersions = new Map<string, number>();
const accountResources = ["home", "covers", "categories", "works", "services", "service-settings", "navigation", "introduction", "work-display", "work-settings", "watermark", "uploads", "storage", "account"];
export function dataRevision(...resources: string[]) {
  return resources.map(resource => dataVersions.get(resource) || 0).join(",");
}
const accountRevision = () => dataRevision(...accountResources);
let accountCache: {token: string; account: Account; revision: string; loadedAt: number} | null = null;
let accountPending: {token: string; revision: string; promise: Promise<Account>} | null = null;
export function cachedAccount(): Account | null {
  return accountCache && accountCache.token === session()?.token && accountCache.revision === accountRevision() && Date.now() - accountCache.loadedAt < 60000 ? accountCache.account : null;
}
export function saveSession(value: Session) {
  accountCache = null;
  accountPending = null;
  Taro.setStorageSync("yingji.session", value);
}
export function logoutLocal() {
  accountCache = null;
  Taro.removeStorageSync("yingji.session");
  setDiagnosticAccount("");
}
export async function api<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  data?: Record<string, unknown>,
  authenticated = true,
  headers?: Record<string, string>,
): Promise<T> {
  if (!API_BASE_URL) throw new Error("尚未配置业务接口");
  // 仅开发构建的HTTP联调开启调试，正式构建由压缩器剔除此分支。
  if (process.env.NODE_ENV === "development" && API_BASE_URL.startsWith("http://") &&
      Taro.getDeviceInfo().platform !== "devtools" &&
      Taro.getAccountInfoSync().miniProgram.envVersion !== "release") {
    httpDebugReady ??= Taro.setEnableDebug({enableDebug: true}).catch(failure => {
      httpDebugReady = undefined;
      throw failure;
    });
    await httpDebugReady;
  }
  const current = session();
  setDiagnosticAccount(current?.homeId || "");
  if (authenticated && !current) throw new Error("请先登录");
  const started = Date.now();
  const result = await Taro.request<T & { requestId?: string; error?: { message: string; code?: string } }>({
    url: API_BASE_URL.replace(/\/$/, "") + path,
    method,
    data,
    timeout: 15000,
    header: {
      "content-type": "application/json",
      ...headers,
      ...((authenticated || path.startsWith("/v1/public/homes/")) && current
        ? { Authorization: `Bearer ${current.token}` }
        : {}),
    },
  }).catch(failure => {
    if (current?.token === session()?.token) recordRequest({time: started, method, path, status: 0, durationMs: Date.now() - started, requestId: ""});
    throw failure;
  });
  if (current?.token === session()?.token) recordRequest({time: started, method, path, status: result.statusCode, durationMs: Date.now() - started,
    requestId: result.data?.requestId || String(result.header?.["x-request-id"] || result.header?.["X-Request-ID"] || "")});
  if (result.statusCode === 401 && result.data?.error?.code !== "INVALID_WORK_PASSWORD" && authenticated && current?.token === session()?.token) logoutLocal();
  if (result.statusCode < 200 || result.statusCode >= 300)
    throw new ApiRequestError(
      result.data?.error?.message || `接口请求失败（${result.statusCode}）`,
      result.data?.requestId || String(result.header?.["x-request-id"] || result.header?.["X-Request-ID"] || ""),
      result.statusCode,
      result.data?.error?.code,
    );
  if (current?.token === session()?.token && path.startsWith("/v1/me/payment-orders/") &&
      result.data && typeof result.data === "object" && "status" in result.data &&
      ["delivered", "refunded"].includes(String(result.data.status))) {
    for (const resource of ["account", "storage"])
      dataVersions.set(resource, (dataVersions.get(resource) || 0) + 1);
  }
  if (method !== "GET" && path.startsWith("/v1/me/") && current?.token === session()?.token &&
      !/\/(likes\/[^/]+\/share|watermark\/preview)(\?|$)/.test(path)) {
    const parts = path.split("?")[0].split("/").slice(3);
    parts.forEach((_, index) => {
      const resource = parts.slice(0, index + 1).join("/");
      dataVersions.set(resource, (dataVersions.get(resource) || 0) + 1);
    });
  }
  if (method !== "GET" && /\/v1\/public\/homes\/[^/]+\/bookings/.test(path) && current?.token === session()?.token)
    dataVersions.set("bookings", (dataVersions.get("bookings") || 0) + 1);
  return result.data;
}
export async function loginWithCode(code: string) {
  const result = await api<Session>(
    "/v1/auth/access-code",
    "POST",
    { code: code.trim() },
    false,
  );
  Taro.setStorageSync("yingji.session", result);
  return result;
}
export async function loginWithWechat() {
  const {code} = await Taro.login();
  const inviteCode = pendingInvitation();
  const result = await api<Session>("/v1/auth/wechat", "POST", {code, agreementAccepted: true, ...(inviteCode ? {inviteCode} : {})}, false);
  Taro.setStorageSync("yingji.session", result);
  clearInvitation();
  return result;
}
export async function logout() {
  try {
    await api("/v1/auth/logout", "POST", {});
  } finally {
    logoutLocal();
  }
}
export async function getAccount(force = false): Promise<Account> {
  const token = session()?.token;
  const revision = accountRevision();
  if (!force && accountCache && accountCache.token === token && accountCache.revision === revision && Date.now() - accountCache.loadedAt < 60000) return accountCache.account;
  if (accountPending && accountPending.token === token && accountPending.revision === revision) return accountPending.promise;
  const promise = api<Account>("/v1/me").then(account => {
    if (!token || token !== session()?.token) return account;
    if (revision !== accountRevision()) return getAccount(true);
    accountCache = {token, account, revision, loadedAt: Date.now()};
    return account;
  }).catch(async failure => {
    const current = session();
    if (failure instanceof ApiRequestError && failure.errorCode === "WORKSPACE_ACCESS_REVOKED" && current && token === current.token && current.actorHomeId) {
      saveSession(await api<Session>("/v1/me/collaboration/switch", "POST", {workspaceId: current.actorHomeId}));
      const account = await getAccount(true);
      void Taro.reLaunch({url: "/pages/home/index"});
      return account;
    }
    throw failure;
  }).finally(() => {if (accountPending?.promise === promise) accountPending = null;});
  accountPending = {token: token || "", revision, promise};
  return promise;
}
export const updateTemplate = (templateId: number) =>
  api<{ home: HomePage }>("/v1/me/home", "PATCH", { templateId });
export interface LocalMediaFile {
  path: string;
  size: number;
  mime: string;
}
export async function uploadMedia(file: LocalMediaFile, requestKey: string, purpose?: "home-cover" | "introduction-video" | "home-video" | "work-image", onProgress?: (progress: number) => void) {
  const ticket = await api<{
    id: string;
    upload: { url: string; name: string; formData: Record<string, string> };
  }>("/v1/me/uploads", "POST", {
    requestKey,
    name: file.path.split("/").pop() || "media",
    size: file.size,
    mime: file.mime,
    ...(purpose ? {purpose} : {}),
  });
  const task = Taro.uploadFile({
    url: ticket.upload.url,
    filePath: file.path,
    name: ticket.upload.name,
    formData: ticket.upload.formData,
    timeout: 600000,
  });
  if (onProgress) task.progress(event => onProgress(event.progress));
  const uploaded = await task;
  if (uploaded.statusCode < 200 || uploaded.statusCode >= 300)
    throw new Error(`COS上传失败（${uploaded.statusCode}），可重新上传`);
  return api<{id: string; url: string; mime: string}>(`/v1/me/uploads/${ticket.id}/complete`, "POST", {});
}
export function uploadProfileImage(file: LocalMediaFile, purpose?: "home-cover", onProgress?: (progress: number) => void) {
  if (!file.mime.startsWith("image/")) throw new Error("请选择图片");
  return uploadMedia(file, `${Date.now()}-${Math.random().toString(36).slice(2)}-profile`, purpose, onProgress);
}
export function uploadIntroductionVideo(file: LocalMediaFile, onProgress?: (progress: number) => void) {
  if (file.mime !== "video/mp4") throw new Error("请选择MP4视频");
  return uploadMedia(file, `${Date.now()}-${Math.random().toString(36).slice(2)}-intro-video`, "introduction-video", onProgress);
}
export function uploadHomeVideo(file: LocalMediaFile, onProgress?: (progress: number) => void) {
  if (file.mime !== "video/mp4") throw new Error("请选择MP4视频");
  return uploadMedia(file, `${Date.now()}-${Math.random().toString(36).slice(2)}-home-video`, "home-video", onProgress);
}
export async function uploadWork(
  file: LocalMediaFile,
  name: string,
  cover?: LocalMediaFile,
) {
  if (cover && !["image/jpeg", "image/png", "image/webp"].includes(cover.mime))
    throw new Error("作品封面必须是图片");
  const requestKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const media = await uploadMedia(file, `${requestKey}-media`);
  const coverMedia = cover ? await uploadMedia(cover, `${requestKey}-cover`) : undefined;
  return api<{ home: HomePage }>("/v1/me/works", "POST", {
    name,
    mediaIds: [media.id],
    ...(coverMedia ? {coverMediaId: coverMedia.id} : {}),
  });
}
