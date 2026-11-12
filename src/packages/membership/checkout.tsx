import {Button, View} from "@tarojs/components";
import {useRef, useState} from "react";
import Taro, {useRouter} from "@tarojs/taro";
import {membershipPlan} from "../../domain/membership";
import {paymentProducts} from "../../domain/payment-products";
import {buyProduct, checkProductPayment, getPaymentQuote, pendingPaymentId, type PaymentQuote} from "../../services/payments";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {profileFailure} from "../../services/profile";
import "./details.scss";

export default function MembershipCheckout() {
  const {params} = useRouter();
  const plan = membershipPlan(params.plan);
  const product = paymentProducts.find(item => item.kind === "membership" && item.plan === plan.plan)!;
  const [quote, setQuote] = useState<PaymentQuote | null>(null), [error, setError] = useState("");
  const [busy, setBusy] = useState(false), [pending, setPending] = useState(() => Boolean(pendingPaymentId(product.productId)));
  const working = useRef(false);
  async function refresh() {
    try {setQuote(await getPaymentQuote(product.productId)); setError("");}
    catch (failure) {setError((failure as Error).message);}
  }
  useRefreshOnShow(["account", "payment-orders"], refresh);
  async function purchase() {
    if (working.current || !quote?.available) return;
    working.current = true; setBusy(true);
    try {
      const order = pending ? await checkProductPayment(product.productId) : await buyProduct(product.productId, quote.totalFen);
      if (order?.status === "delivered") void Taro.showToast({title: "会员已开通", icon: "success"});
      else if (order?.status === "pending") void Taro.showToast({title: "支付结果确认中，请稍后查询", icon: "none"});
      await refresh();
    } catch (failure) {profileFailure(failure); await refresh();}
    finally {setPending(Boolean(pendingPaymentId(product.productId))); working.current = false; setBusy(false);}
  }
  const upgrading = quote?.action === "upgrade";
  return <View className="membership-detail membership-checkout">
    <View className="detail-title">{plan.name}会员</View>
    <View className="checkout-price">￥{quote ? Number((quote.totalFen / 100).toFixed(2)) : plan.price}<View className="price-unit">{upgrading ? "升级差价" : "/年"}</View></View>
    <View className="checkout-row"><View>{upgrading ? "原会员到期日" : "套餐周期"}</View><View>{upgrading && quote.expiresAt ? new Date(quote.expiresAt * 1000).toLocaleDateString() : "12个月"}</View></View>
    <View className="checkout-row"><View>存储空间</View><View>{plan.space}G</View></View>
    <View className="checkout-row"><View>主页模板</View><View>{plan.templates}套</View></View>
    <View className="checkout-row" onClick={() => void Taro.navigateTo({url: "/packages/membership/equity"}).catch(profileFailure)}><View>完整权益</View><View className="detail-link">查看对比</View></View>
    <View className="detail-note">{error || (upgrading ? `按剩余${quote.remainingMonths}个自然月计算套餐差价，升级后沿用原到期日。` : "新开通从支付成功起计算12个自然月。同档续费从原到期日顺延12个月。")}</View>
    {error && <Button className="feedback-button" onClick={() => void refresh()}>重新获取价格</Button>}
    <Button className="detail-button" loading={busy} disabled={busy || !quote?.available || Boolean(error)} onClick={() => void purchase()}>{pending ? "查询支付结果" : quote?.available ? (upgrading ? "支付差价并升级" : "确认购买") : "支付配置确认中"}</Button>
    <Button className="feedback-button" openType="feedback">联系反馈</Button>
  </View>;
}
