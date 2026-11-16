import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect, useRef, useState} from "react";
import {Button, Text, View} from "@tarojs/components";
import Taro, {usePullDownRefresh} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {cancelStorage, getStorage, requestStorage, storageAmount, type StorageInfo} from "../../services/storage";
import {profileFailure} from "../../services/profile";
import {buyProduct, checkProductPayment, pendingPaymentId} from "../../services/payments";
import "./storage.scss";

const statusNames = {pending: "待处理", applied: "已开通", cancelled: "已取消"};
export default function Storage() {
  const [info, setInfo] = useState<StorageInfo | null>(null), [error, setError] = useState("");
  const [selected, setSelected] = useState("20g"), [busy, setBusy] = useState(false);
  const working = useRef(false), sequence = useRef(0), requestKey = useRef("");
  async function refresh() {
    const current = ++sequence.current;
    setError("");
    try {const data = await getStorage(); if (current === sequence.current) setInfo(data);}
    catch (failure) {if (current === sequence.current) {setInfo(null); setError((failure as Error).message);}}
    finally {void Taro.stopPullDownRefresh();}
  }
  useRefreshOnShow(["storage", "uploads", "works"], refresh);
  useEffect(() => () => {sequence.current++;}, []);
  usePullDownRefresh(() => {void refresh();});
  const pending = info?.requests.find(item => item.status === "pending");
  const paymentProduct = info?.paymentProducts?.find(item => `${item.additionalGiB}g` === selected);
  const paymentPending = Boolean(paymentProduct && pendingPaymentId(paymentProduct.productId));
  async function submit() {
    if (!info || working.current || pending || !info.eligible) return;
    working.current = true; setBusy(true);
    requestKey.current ||= `${Date.now()}-${Math.random().toString(36).slice(2)}-storage`;
    try {
      if (info.paymentAvailable) {
        const product = paymentProduct;
        if (!product || !info.remainingMonths) throw new Error("请刷新会员有效期后重试");
        const order = pendingPaymentId(product.productId) ? await checkProductPayment(product.productId)
          : await buyProduct(product.productId, product.totalFen ?? product.monthlyPrice * 100 * info.remainingMonths);
        if (order?.status === "delivered") void Taro.showToast({title: "扩容已开通", icon: "success"});
        else if (order?.status === "pending") void Taro.showToast({title: "支付结果确认中，请稍后查询", icon: "none"});
        await refresh();
        return;
      }
      await requestStorage(selected, requestKey.current);
      requestKey.current = "";
      await refresh();
      void Taro.showToast({title: "申请已提交，等待处理", icon: "none"});
    } catch (failure) {profileFailure(failure); await refresh();}
    finally {working.current = false; setBusy(false);}
  }
  async function cancel() {
    if (!pending || working.current) return;
    working.current = true; setBusy(true);
    try {
      const result = await Taro.showModal({title: "取消扩容申请", content: "取消后可重新选择容量提交，当前空间保持不变。", confirmText: "取消申请"});
      if (!result.confirm) return;
      await cancelStorage(pending.id); await refresh();
    } catch (failure) {profileFailure(failure); await refresh();}
    finally {working.current = false; setBusy(false);}
  }
  if (!info) return <PageState error={error} retry={() => void refresh()} />;
  const {quota} = info, offer = info.offers.find(item => item.id === selected);
  const ratio = Math.min(100, (quota.usedBytes + quota.reservedBytes) / quota.totalBytes * 100);
  const totalPrice = info.paymentAvailable && paymentProduct?.totalFen != null
    ? paymentProduct.totalFen / 100 : (offer?.monthlyPrice || 0) * (info.remainingMonths || 0);
  let estimate = "会员有效期未设置或已到期，参考费用待后台确认";
  if (info.remainingMonths) estimate = `按剩余会员期限${info.remainingMonths}个月${info.paymentAvailable ? "计费，合计" : "估算，参考费用"} ¥${totalPrice.toFixed(2)}`;
  return <View className="storage-page">
    <View className="storage-heading"><Text>存储空间</Text><Button className="storage-refresh" disabled={busy} onClick={() => void refresh()}>刷新</Button></View>
    {error && <View className="storage-error">{error}<Text onClick={() => void refresh()}>重试</Text></View>}
    <View className="storage-remaining">剩余 {storageAmount(quota.availableBytes)}</View>
    <View className="storage-track"><View className="storage-fill" style={{width: `${ratio}%`}} /></View>
    <View className="storage-usage">已用 {storageAmount(quota.usedBytes)} / 共 {storageAmount(quota.totalBytes)}</View>
    <View className="storage-breakdown"><View>套餐空间<Text>{storageAmount(quota.baseBytes)}</Text></View><View>已开通扩容<Text>{storageAmount(quota.expansionBytes)}</Text></View><View>上传预占<Text>{storageAmount(quota.reservedBytes)}</Text></View></View>
    <View className="storage-title">扩容空间</View>
    <View className="storage-copy">选择需要增加的容量</View>
    <View className="storage-offers">{info.offers.map(item => <Button className={`storage-offer ${selected === item.id ? "selected" : ""}`} disabled={busy || Boolean(pending) || !info.eligible} key={item.id} onClick={() => {setSelected(item.id); requestKey.current = "";}}><View>+{item.additionalGiB}G</View><View className="storage-offer-price">{info.paymentAvailable ? "" : "参考 "}¥{item.monthlyPrice}/月</View></Button>)}</View>
    {offer && <View className="storage-preview">开通后总空间 <Text>{storageAmount(quota.totalBytes + offer.additionalGiB * 1024 ** 3)}</Text></View>}
    {offer && <View className="storage-copy storage-estimate">{estimate}</View>}
    <View className="storage-copy storage-explanation">{info.paymentAvailable ? "按剩余会员自然月数一次购买，扩容空间与会员同日到期。不足一个月按一个月计算，一年套餐为12个月。支付确认后自动开通。" : "参考费用按剩余自然月估算，不足一个月按一个月计算，一年套餐为12个月。内测由后台处理申请，提交不扣费、不立即增加容量。具体费用、开通时间及有效期会在处理前确认。"}</View>
    {!info.eligible ? <Button className="storage-primary" onClick={() => void Taro.navigateTo({url: "/packages/membership/index"}).catch(profileFailure)}>先开通或续费会员</Button> : pending ? <View className="storage-pending"><View>已申请增加 {pending.additionalGiB}G，等待处理</View><Button loading={busy} disabled={busy} onClick={() => void cancel()}>取消申请</Button></View> : <Button className="storage-primary" loading={busy} disabled={busy || !offer || (info.paymentAvailable && !info.remainingMonths)} onClick={() => void submit()}>{info.paymentAvailable ? (paymentPending ? "查询支付结果" : "支付并扩容") : "提交扩容申请"}</Button>}
    <View className="storage-title">最近申请</View>
    {!info.requests.length ? <View className="storage-copy">暂无扩容申请</View> : info.requests.map(item => <View className="storage-record" key={item.id}><View><Text>增加 {item.additionalGiB}G</Text><Text className={`storage-status ${item.status}`}>{statusNames[item.status]}</Text></View><View className="storage-copy">{new Date(item.createdAt * 1000).toLocaleDateString()}{item.status === "applied" && item.quotaAfterBytes !== null ? ` · 开通后总空间 ${storageAmount(item.quotaAfterBytes)}` : ""}</View></View>)}
    <View className="storage-copy storage-footer">显示最近20条申请。扩容仅增加存储空间，不改变会员等级和其他权益。上传中的文件会预占空间。</View>
  </View>;
}
