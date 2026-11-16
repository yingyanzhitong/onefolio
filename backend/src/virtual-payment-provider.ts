import {createHmac} from "node:crypto";
import {createWechatAccessTokenService} from "./home-code";
import {exchangeWechatSession} from "./wechat-auth";
import {observe} from "./observation";
import {ApiError, requireValue, type Env, type Tenant} from "./types";

const accessToken = createWechatAccessTokenService();

export function paymentConfigured(env: Env) {
  return Boolean(env.WECHAT_APP_ID && env.WECHAT_APP_SECRET && env.WECHAT_VIRTUAL_OFFER_ID && env.WECHAT_VIRTUAL_APP_KEY);
}

export function paymentEnvironment(env: Env) {
  const value = env.WECHAT_VIRTUAL_ENV || "0";
  requireValue(value === "0" || value === "1", "支付环境配置无效");
  return Number(value);
}

export function paymentSignature(key: string, value: string) {
  return createHmac("sha256", key).update(value).digest("hex");
}

export async function paymentIdentity(env: Env, tenant: Tenant, code: string) {
  const identity = await exchangeWechatSession(env, code);
  const account = await env.DB.prepare("SELECT wechat_app_id,wechat_open_id FROM tenants WHERE id=? AND status='active'")
    .bind(tenant.actor_id || tenant.id).first<{wechat_app_id: string; wechat_open_id: string}>();
  if (!account || account.wechat_app_id !== env.WECHAT_APP_ID || account.wechat_open_id !== identity.openid)
    throw new ApiError(403, "PAYMENT_ACCOUNT_MISMATCH", "请使用当前账号绑定的微信支付");
  if (!identity.session_key)
    throw new ApiError(503, "PAYMENT_SESSION_UNAVAILABLE", "微信支付登录态不可用，请重试");
  return {openid: identity.openid, sessionKey: identity.session_key};
}

export function signedPayment(env: Env, order: {id: string; product_id: string; price_fen: number; sale_price_fen: number; quantity: number; environment: number}, sessionKey: string) {
  const signData = JSON.stringify({
    offerId: env.WECHAT_VIRTUAL_OFFER_ID, buyQuantity: order.quantity,
    env: order.environment, currencyType: "CNY", productId: order.product_id,
    goodsPrice: order.price_fen, outTradeNo: order.id, attach: order.id,
    ...(order.sale_price_fen < order.price_fen ? {activitySellingPrice: order.sale_price_fen} : {}),
  });
  return {mode: "short_series_goods" as const, signData,
    paySig: paymentSignature(env.WECHAT_VIRTUAL_APP_KEY!, "requestVirtualPayment&" + signData),
    signature: paymentSignature(sessionKey, signData)};
}

export async function virtualPaymentApi(env: Env, path: "/xpay/query_order" | "/xpay/notify_provide_goods" | "/xpay/query_publish_goods", input: Record<string, unknown>) {
  if (!paymentConfigured(env)) throw new ApiError(503, "PAYMENT_NOT_CONFIGURED", "虚拟支付尚未配置");
  const body = JSON.stringify(input);
  try {
    const token = await accessToken(env);
    const url = new URL("https://api.weixin.qq.com" + path);
    url.search = new URLSearchParams({access_token: token, pay_sig: paymentSignature(env.WECHAT_VIRTUAL_APP_KEY!, path + "&" + body)}).toString();
    const response = await (env.WECHAT_FETCH || fetch)(url, {method: "POST", headers: {"content-type": "application/json"}, body, redirect: "manual", signal: AbortSignal.timeout(8000)});
    const result = await response.json() as {errcode?: number; errmsg?: string; order?: Record<string, unknown>};
    if (!response.ok || result.errcode !== 0) {
      observe(env, "warn", "payment.provider.failed", {operation: path, providerCode: result.errcode, statusCode: response.status});
      throw new ApiError(503, "PAYMENT_PROVIDER_UNAVAILABLE", "微信订单暂不可用，请稍后刷新订单");
    }
    return result;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // 请求地址包含支付签名和access_token，网络异常不写入日志。
    observe(env, "warn", "payment.provider.failed", {operation: path});
    throw new ApiError(503, "PAYMENT_PROVIDER_UNAVAILABLE", "微信订单暂不可用，请稍后刷新订单");
  }
}
