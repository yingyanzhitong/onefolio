import {paymentProducts} from "../../src/domain/payment-products";
import {addMembershipMonths, remainingMembershipMonths} from "../../src/domain/membership-period";
import {membershipHome, hasActiveMembership} from "./membership";
import {loadPortfolio} from "./portfolio-store";
import {applyPaymentEntitlements, capturePaymentBaseline, planLevels} from "./payment-entitlements";
import {paymentConfigured, paymentEnvironment, paymentIdentity, signedPayment, virtualPaymentApi} from "./virtual-payment-provider";
import {randomToken, sha} from "./crypto";
import {observe} from "./observation";
import {ApiError, now, requireValue, text, type Env, type Tenant} from "./types";
import {membershipCode} from "./home-code";

type Product = typeof paymentProducts[number];
interface PaymentOrder {
  id: string; tenant_id: string; request_key: string; openid: string;
  product_id: string; product: Product; price_fen: number; sale_price_fen: number;
  quantity: number; environment: number; action: "membership" | "renew" | "upgrade" | "storage";
  status: "pending" | "delivered" | "refunded" | "closed";
  paid_at: number | null; delivered_at: number | null; starts_at: number | null; expires_at: number | null;
  wx_order_id: string | null; provider_notified_at: number | null;
}
const publicOrder = (row: PaymentOrder) => ({id: row.id, productId: row.product_id, name: row.product.name,
  status: row.status, totalFen: row.sale_price_fen * row.quantity, quantity: row.quantity,
  paidAt: row.paid_at, expiresAt: row.expires_at});

export function paymentQuote(env: Env, tenant: Tenant, productId: string) {
  const product = paymentProducts.find(item => item.productId === productId);
  requireValue(product, "请选择有效的支付商品");
  const home = membershipHome(tenant), active = hasActiveMembership(tenant);
  const remaining = remainingMembershipMonths(home.membershipExpiresAt);
  let action: PaymentOrder["action"] = product.kind === "storage" ? "storage" : "membership";
  let quantity = 1, salePriceFen = product.priceFen, expiresAt: number | null = null;
  if (product.kind === "storage") {
    requireValue(active && remaining, "请先开通有有效期的会员，再购买扩容");
    quantity = remaining;
    expiresAt = Math.floor(Date.parse(home.membershipExpiresAt!) / 1000);
  } else if (active) {
    const current = paymentProducts.find(item => item.kind === "membership" && item.plan === tenant.plan);
    requireValue(planLevels[product.plan] >= planLevels[tenant.plan], "请在当前会员到期后开通低版本会员");
    requireValue(remaining, "当前会员长期有效，无需续费或升级");
    if (product.plan === tenant.plan) action = "renew";
    else {
      requireValue(current, "当前会员等级暂不支持此升级");
      action = "upgrade";
      quantity = Math.ceil(remaining / 12);
      salePriceFen = Math.round((product.priceFen - current.priceFen) * remaining / (12 * quantity));
      expiresAt = Math.floor(Date.parse(home.membershipExpiresAt!) / 1000);
    }
  }
  return {product, action, quantity, salePriceFen, totalFen: salePriceFen * quantity, expiresAt,
    currentMembership: {plan: tenant.plan, active, expiresAt: home.membershipExpiresAt || null},
    available: paymentConfigured(env), environment: paymentEnvironment(env), remainingMonths: remaining};
}

export async function createPaymentOrder(env: Env, tenant: Tenant, input: Record<string, unknown>) {
  if (!paymentConfigured(env)) throw new ApiError(503, "PAYMENT_NOT_CONFIGURED", "虚拟支付尚未配置");
  requireValue(Object.keys(input).every(key => ["productId", "requestKey", "code", "expectedTotalFen", "expectedHomeId"].includes(key)), "支付参数无效");
  if (input.expectedHomeId !== undefined && input.expectedHomeId !== tenant.id)
    throw new ApiError(403, "PAYMENT_ACCOUNT_MISMATCH", "请切换到电脑端的账号后再支付");
  const productId = text(input.productId, "商品ID", 64), requestKey = text(input.requestKey, "订单请求编号", 80);
  requireValue(/^[a-zA-Z0-9_-]{16,80}$/.test(requestKey), "订单请求编号无效");
  const identity = await paymentIdentity(env, tenant, text(input.code, "微信登录凭证", 256));
  if ((await env.STATE.rateLimit(["payment:" + await sha(tenant.id)], 60))[0] > 20)
    throw new ApiError(429, "PAYMENT_RATE_LIMITED", "操作频繁，请稍后重试");
  const order = await env.DB.transaction(async db => {
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE", [tenant.id]);
    const existing = await db.prepare("SELECT * FROM virtual_payment_orders WHERE tenant_id=? AND request_key=?").bind(tenant.id, requestKey).first<PaymentOrder>();
    if (existing) {
      requireValue(existing.product_id === productId && existing.status === "pending" && existing.openid === identity.openid && existing.environment === paymentEnvironment(env) && existing.sale_price_fen * existing.quantity === input.expectedTotalFen, "请求编号已用于其他订单，请重新下单");
      return existing;
    }
    const current = await loadPortfolio(db, tenant.id, "none");
    if (!current || current.status !== "active" || current.auth_version !== tenant.auth_version)
      throw new ApiError(401, "UNAUTHORIZED", "登录状态已变化，请重新登录");
    const quote = paymentQuote(env, {...current, actor_id: tenant.actor_id}, productId);
    if (input.expectedTotalFen !== quote.totalFen)
      throw new ApiError(409, "PAYMENT_QUOTE_CHANGED", "套餐或金额已变化，请刷新后重新确认");
    const result = await db.query<PaymentOrder>(`INSERT INTO virtual_payment_orders
      (id,tenant_id,request_key,openid,product_id,product,price_fen,sale_price_fen,quantity,environment,action,created_at,expires_at)
      VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [randomToken().slice(0, 32), tenant.id, requestKey, identity.openid, productId, JSON.stringify(quote.product),
        quote.product.priceFen, quote.salePriceFen, quote.quantity, quote.environment, quote.action, now(), quote.expiresAt]);
    return result.results[0];
  });
  return {order: publicOrder(order), payment: signedPayment(env, order, identity.sessionKey)};
}

export async function membershipPaymentCode(env: Env, tenant: Tenant, productId: string, expectedTotalFen: number, codeService = membershipCode) {
  const quote = paymentQuote(env, tenant, productId);
  requireValue(quote.product.kind === "membership", "请选择会员套餐");
  if (expectedTotalFen !== quote.totalFen) throw new ApiError(409, "PAYMENT_QUOTE_CHANGED", "套餐或金额已变化，请重新确认差价");
  if (!quote.available) throw new ApiError(503, "PAYMENT_NOT_CONFIGURED", "微信小程序支付尚未配置");
  const index = paymentProducts.filter(product => product.kind === "membership").findIndex(product => product.productId === productId);
  const code = await codeService(env, tenant, String(index));
  return {...code, quote, homeId: tenant.id, baseline: {plan: tenant.plan, expiresAt: membershipHome(tenant).membershipExpiresAt || null}};
}

export async function checkPaymentOrder(env: Env, tenantId: string, id: string) {
  let order = await env.DB.prepare("SELECT * FROM virtual_payment_orders WHERE tenant_id=? AND id=?").bind(tenantId, id).first<PaymentOrder>();
  if (!order) throw new ApiError(404, "PAYMENT_ORDER_NOT_FOUND", "订单不存在");
  if (["closed", "refunded"].includes(order.status)) return publicOrder(order);
  if (order.environment !== paymentEnvironment(env))
    throw new ApiError(409, "PAYMENT_ENVIRONMENT_CHANGED", "订单支付环境已变化，请联系反馈核查");
  const result = await virtualPaymentApi(env, "/xpay/query_order", {openid: order.openid, env: order.environment, order_id: order.id});
  const remote = result.order;
  requireValue(remote && remote.order_id === order.id && remote.env_type === order.environment + 1, "微信订单与当前订单不匹配");
  const remoteStatus = remote.status;
  if ([2, 3, 4].includes(Number(remoteStatus))) {
    requireValue([0, 7].includes(Number(remote.order_type)) && remote.order_fee === order.sale_price_fen * order.quantity && typeof remote.wx_order_id === "string" && remote.wx_order_id.length > 0, "微信订单金额或凭据不匹配");
    const paidAt = Number(remote.paid_time);
    requireValue(Number.isSafeInteger(paidAt) && paidAt > 0 && paidAt <= now() + 300, "微信支付时间无效");
    await env.DB.transaction(async db => {
      const account = (await db.query<{status: string}>("SELECT status FROM tenants WHERE id=$1 FOR UPDATE", [tenantId])).results[0];
      const locked = await db.prepare("SELECT * FROM virtual_payment_orders WHERE id=? FOR UPDATE").bind(id).first<PaymentOrder>();
      if (!account || account.status !== "active" || !locked) throw new ApiError(409, "PAYMENT_ACCOUNT_UNAVAILABLE", "账号状态已变化，订单将继续保留供核查");
      if (locked.status !== "pending") return;
      if (locked.expires_at !== null && locked.expires_at <= paidAt)
        throw new ApiError(409, "PAYMENT_ENTITLEMENT_EXPIRED", "会员已到期，已付款订单待核查处理");
      await capturePaymentBaseline(db, tenantId);
      const current = await loadPortfolio(db, tenantId, "none");
      const currentExpiry = Math.floor(Date.parse(membershipHome(current!).membershipExpiresAt || "") / 1000);
      const startsAt = locked.action === "renew" ? Math.max(paidAt, Number.isFinite(currentExpiry) ? currentExpiry : paidAt) : paidAt;
      const expiresAt = locked.expires_at ?? Math.floor(addMembershipMonths(startsAt * 1000, 12) / 1000);
      await db.query("UPDATE virtual_payment_orders SET status='delivered',wx_order_id=$2,paid_at=$3,delivered_at=$4,starts_at=$5,expires_at=$6 WHERE id=$1", [id, remote.wx_order_id, paidAt, now(), startsAt, expiresAt]);
      await applyPaymentEntitlements(db, tenantId);
    });
  } else if (remoteStatus === 8 && [0, 7].includes(Number(remote.order_type))) {
    requireValue(typeof remote.wx_order_id === "string" && remote.wx_order_id.length > 0 && (!order.wx_order_id || remote.wx_order_id === order.wx_order_id) && remote.order_fee === order.sale_price_fen * order.quantity, "退款订单凭据不匹配");
    await env.DB.transaction(async db => {
      await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE", [tenantId]);
      await db.query("UPDATE virtual_payment_orders SET status='refunded',wx_order_id=$2 WHERE id=$1 AND status IN ('pending','delivered')", [id, remote.wx_order_id]);
      await applyPaymentEntitlements(db, tenantId);
    });
  } else if (remoteStatus === 6) {
    await env.DB.query("UPDATE virtual_payment_orders SET status='closed' WHERE id=$1 AND status='pending'", [id]);
  }
  await env.DB.query("UPDATE virtual_payment_orders SET checked_at=$2 WHERE id=$1", [id, now()]);
  order = (await env.DB.prepare("SELECT * FROM virtual_payment_orders WHERE id=?").bind(id).first<PaymentOrder>())!;
  if (order.status === "delivered" && !order.provider_notified_at && [2, 3].includes(Number(remoteStatus))) {
    await virtualPaymentApi(env, "/xpay/notify_provide_goods", {order_id: id, env: order.environment});
    await env.DB.query("UPDATE virtual_payment_orders SET provider_notified_at=$2 WHERE id=$1", [id, now()]);
  } else if (remoteStatus === 4 && order.status === "delivered" && !order.provider_notified_at) {
    await env.DB.query("UPDATE virtual_payment_orders SET provider_notified_at=$2 WHERE id=$1", [id, now()]);
  }
  return publicOrder(order);
}

export async function paymentOrders(env: Env, tenantId: string) {
  const rows = await env.DB.prepare("SELECT * FROM virtual_payment_orders WHERE tenant_id=? ORDER BY created_at DESC,id DESC LIMIT 20").bind(tenantId).all<PaymentOrder>();
  return {available: paymentConfigured(env), items: rows.results.map(publicOrder)};
}

export async function reconcilePayments(env: Env) {
  if (!paymentConfigured(env)) return;
  const rows = await env.DB.query<{id: string; tenant_id: string}>(`SELECT id,tenant_id FROM virtual_payment_orders
    WHERE environment=$1 AND ((status='pending' AND checked_at<$2)
      OR (status='delivered' AND ((provider_notified_at IS NULL AND checked_at<$2) OR checked_at<$3)))
    ORDER BY checked_at,created_at LIMIT 5`, [paymentEnvironment(env), now() - 300, now() - 86400]);
  for (const row of rows.results) {
    try {await checkPaymentOrder(env, row.tenant_id, row.id);}
    catch {await env.DB.query("UPDATE virtual_payment_orders SET checked_at=$2 WHERE id=$1", [row.id, now()]); observe(env, "warn", "payment.reconcile.pending", {orderId: row.id});}
  }
}
