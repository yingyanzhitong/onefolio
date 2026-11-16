import {Button, View} from "@tarojs/components";
import {useRef, useState} from "react";
import Taro, {useRouter} from "@tarojs/taro";
import {membershipPlan} from "../../domain/membership";
import {paymentProducts} from "../../domain/payment-products";
import {buyProduct, checkProductPayment, getPaymentQuote, pendingPaymentId, type PaymentQuote} from "../../services/payments";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {profileFailure} from "../../services/profile";
import {getAccount, loginWithWechat, session} from "../../services/api";
import Agreement from "../account/Agreement";
import "./details.scss";

export default function MembershipCheckout() {
  const {params} = useRouter();
  const plan = membershipPlan(params.plan);
  const product = paymentProducts.find(item => item.kind === "membership" && item.plan === plan.plan)!;
  const [quote, setQuote] = useState<PaymentQuote | null>(null), [error, setError] = useState("");
  const [busy, setBusy] = useState(false), [pending, setPending] = useState(() => Boolean(pendingPaymentId(product.productId)));
  const [needsLogin, setNeedsLogin] = useState(() => !session()), [accepted, setAccepted] = useState(false);
  const [completed, setCompleted] = useState<{totalFen: number; upgraded: boolean} | null>(null);
  const working = useRef(false);
  async function verifyDesktopAccount() {
    if (params.home && (await getAccount(true)).home.id !== params.home)
      throw new Error("请切换到电脑端的账号或工作台后重新扫码");
  }
  async function refresh() {
    try {
      if (!session()) {setNeedsLogin(true); setQuote(null); setError(""); return;}
      setNeedsLogin(false);
      await verifyDesktopAccount();
      setQuote(await getPaymentQuote(product.productId)); setError("");
    }
    catch (failure) {setQuote(null); setError((failure as Error).message);}
  }
  useRefreshOnShow(["account", "payment-orders"], refresh);
  async function purchase() {
    if (working.current || completed || !quote?.available) return;
    working.current = true; setBusy(true);
    try {
      await verifyDesktopAccount();
      const order = pending ? await checkProductPayment(product.productId) : await buyProduct(product.productId, quote.totalFen, params.home);
      if (order?.status === "delivered") {
        if (params.home) setCompleted({totalFen: order.totalFen ?? quote.totalFen, upgraded: quote.action === "upgrade"});
        void Taro.showToast({title: quote.action === "upgrade" ? "会员已升级" : "会员已开通", icon: "success"});
      }
      else if (order?.status === "pending") void Taro.showToast({title: "支付结果确认中，请稍后查询", icon: "none"});
      await refresh();
    } catch (failure) {profileFailure(failure); await refresh();}
    finally {setPending(Boolean(pendingPaymentId(product.productId))); working.current = false; setBusy(false);}
  }
  const upgrading = quote?.action === "upgrade";
  async function login() {
    if (!accepted || working.current) return;
    working.current = true; setBusy(true);
    try {await loginWithWechat(); await refresh();}
    catch (failure) {profileFailure(failure);}
    finally {working.current = false; setBusy(false);}
  }
  if (completed) return <View className="membership-detail membership-checkout">
    <View className="detail-title">{completed.upgraded ? "会员已升级" : "会员已开通"}</View>
    <View className="checkout-row"><View>支付金额</View><View>￥{(completed.totalFen / 100).toFixed(2)}</View></View>
    <View className="detail-note">支付完成，电脑端将同步更新会员状态。</View>
    <Button className="detail-button" onClick={() => void Taro.reLaunch({url: "/pages/home/index"}).catch(profileFailure)}>完成</Button>
  </View>;
  return <View className="membership-detail membership-checkout">
    <View className="detail-title">{plan.name}会员</View>
    <View className="checkout-price">￥{quote ? Number((quote.totalFen / 100).toFixed(2)) : "—"}<View className="price-unit">{quote ? upgrading ? "升级差价" : "/年" : "等待报价"}</View></View>
    <View className="checkout-row"><View>{upgrading ? "原会员到期日" : "套餐周期"}</View><View>{upgrading && quote.expiresAt ? new Date(quote.expiresAt * 1000).toLocaleDateString() : "12个月"}</View></View>
    <View className="checkout-row"><View>存储空间</View><View>{plan.space}G</View></View>
    <View className="checkout-row"><View>主页模板</View><View>{plan.templates}套</View></View>
    <View className="checkout-row" onClick={() => void Taro.navigateTo({url: "/packages/membership/equity"}).catch(profileFailure)}><View>完整权益</View><View className="detail-link">查看对比</View></View>
    <View className="detail-note">{error || (upgrading ? `按剩余${quote.remainingMonths}个自然月计算套餐差价，升级后沿用原到期日。` : "新开通从支付成功起计算12个自然月。同档续费从原到期日顺延12个月。")}</View>
    {error && <Button className="feedback-button" onClick={() => void refresh()}>重新获取价格</Button>}
    {params.home && error.includes("切换到电脑端") && <Button className="feedback-button" onClick={() => void Taro.navigateTo({url: "/packages/collaboration/workspaces"}).catch(profileFailure)}>切换工作台</Button>}
    {needsLogin ? <>
      <Agreement accepted={accepted} tips={false} onChange={setAccepted} />
      <Button className="detail-button" loading={busy} disabled={busy || !accepted} onClick={() => void login()}>微信登录并继续</Button>
    </> : <Button className="detail-button" loading={busy} disabled={busy || !quote?.available || Boolean(error)} onClick={() => void purchase()}>{pending ? "查询支付结果" : quote?.available ? (upgrading ? "支付差价并升级" : "确认购买") : "支付配置确认中"}</Button>}
    <Button className="feedback-button" openType="feedback">联系反馈</Button>
  </View>;
}
