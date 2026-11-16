import Taro from "@tarojs/taro";
import {api, getAccount, session} from "./api";

export interface PaymentQuote {
  product: {productId: string; name: string; priceFen: number; months: number; spaceGiB: number};
  action: "membership" | "renew" | "upgrade" | "storage";
  available: boolean; quantity: number; totalFen: number; expiresAt: number | null; remainingMonths: number | null;
}
export interface PaymentOrder {id: string; productId: string; status: "pending" | "delivered" | "refunded" | "closed"; totalFen: number; expiresAt: number | null;}
interface NativePayment {mode: "short_series_goods"; signData: string; paySig: string; signature: string;}
declare const wx: {requestVirtualPayment?: (options: NativePayment & {success: () => void; fail: (error: {errCode?: number; errMsg?: string}) => void}) => void};

export const getPaymentQuote = (productId: string) => api<PaymentQuote>(`/v1/me/payment-quote?productId=${encodeURIComponent(productId)}`);
const orderKey = (productId: string) => `yingji.payment.${session()?.homeId || ""}.${productId}`;
export const pendingPaymentId = (productId: string): string => Taro.getStorageSync(orderKey(productId)) || "";

export async function checkProductPayment(productId: string) {
  const id = pendingPaymentId(productId);
  if (!id) return null;
  const result = await api<PaymentOrder>(`/v1/me/payment-orders/${id}`);
  if (result.status !== "pending") Taro.removeStorageSync(orderKey(productId));
  if (result.status === "delivered" || result.status === "refunded") await getAccount(true);
  return result;
}

export async function buyProduct(productId: string, expectedTotalFen: number, expectedHomeId?: string) {
  const device = Taro.getDeviceInfo();
  if (device.platform === "ios") {
    const [major = 0, minor = 0, patch = 0] = (Taro.getAppBaseInfo().version || "0").split(".").map(Number);
    if (major < 8 || (major === 8 && minor === 0 && patch < 68))
      throw new Error("请更新微信至8.0.68或以上版本后支付");
    if (Number.parseInt(device.system.match(/\d+/)?.[0] || "0", 10) < 15)
      throw new Error("当前支付需要iOS 15或以上系统");
  }
  if (!wx.requestVirtualPayment || !Taro.canIUse("requestVirtualPayment"))
    throw new Error("当前微信版本暂不支持虚拟支付，请更新微信后重试");
  const login = await Taro.login();
  const requestKey = `${Date.now()}-${Math.random().toString(36).slice(2)}-pay`;
  const result = await api<{order: PaymentOrder; payment: NativePayment}>("/v1/me/payment-orders", "POST", {productId, expectedTotalFen, requestKey, code: login.code, ...(expectedHomeId ? {expectedHomeId} : {})});
  Taro.setStorageSync(orderKey(productId), result.order.id);
  try {
    await new Promise<void>((resolve, reject) => wx.requestVirtualPayment!({...result.payment, success: resolve, fail: reject}));
  } catch (error) {
    const failure = error as {errCode?: number; errMsg?: string};
    if (failure.errCode === -2 || /cancel/i.test(failure.errMsg || "")) {
      Taro.removeStorageSync(orderKey(productId));
      return null;
    }
    const messages: Record<number, string> = {
      [-15005]: "微信支付登录态已变化，请重试", [-15007]: "微信支付登录态已过期，请重试",
      [-15006]: "微信支付配置校验失败，请联系反馈", [-15008]: "微信收款资料尚未完成，请联系反馈",
      [-15010]: "该商品尚未发布，请联系反馈", [-15013]: "商品价格与微信后台不一致，请联系反馈",
      [-15014]: "商品发布正在同步，请稍后重试",
      [-15011]: "微信支付环境配置不一致，请联系反馈",
    };
    const message = messages[failure.errCode || 0];
    if (message) Taro.removeStorageSync(orderKey(productId));
    throw new Error(message || failure.errMsg || "微信支付未完成，请查询支付结果");
  }
  for (let attempt = 0; attempt < 10; attempt++) {
    const order = await checkProductPayment(productId);
    if (order?.status !== "pending") return order;
    await new Promise(resolve => setTimeout(resolve, 1200));
  }
  return {status: "pending" as const};
}
