import {useEffect, useRef, useState} from "react";
import {Button, Text, View} from "@tarojs/components";
import Taro, {useDidShow, usePullDownRefresh} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {cancelStorage, getStorage, requestStorage, storageAmount, type StorageInfo} from "../../services/storage";
import {profileFailure} from "../../services/profile";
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
  useDidShow(() => {void refresh();});
  useEffect(() => () => {sequence.current++;}, []);
  usePullDownRefresh(() => {void refresh();});
  const pending = info?.requests.find(item => item.status === "pending");
  async function submit() {
    if (!info || working.current || pending || !info.eligible) return;
    working.current = true; setBusy(true);
    requestKey.current ||= `${Date.now()}-${Math.random().toString(36).slice(2)}-storage`;
    try {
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
  return <View className="storage-page">
    <View className="storage-heading"><Text>存储空间</Text><Button className="storage-refresh" disabled={busy} onClick={() => void refresh()}>刷新</Button></View>
    {error && <View className="storage-error">{error}<Text onClick={() => void refresh()}>重试</Text></View>}
    <View className="storage-remaining">剩余 {storageAmount(quota.availableBytes)}</View>
    <View className="storage-track"><View className="storage-fill" style={{width: `${ratio}%`}} /></View>
    <View className="storage-usage">已用 {storageAmount(quota.usedBytes)} / 共 {storageAmount(quota.totalBytes)}</View>
    <View className="storage-breakdown"><View>套餐空间<Text>{storageAmount(quota.baseBytes)}</Text></View><View>已开通扩容<Text>{storageAmount(quota.expansionBytes)}</Text></View><View>上传预占<Text>{storageAmount(quota.reservedBytes)}</Text></View></View>
    <View className="storage-title">扩容空间</View>
    <View className="storage-copy">选择需要增加的容量</View>
    <View className="storage-offers">{info.offers.map(item => <Button className={`storage-offer ${selected === item.id ? "selected" : ""}`} disabled={busy || Boolean(pending) || !info.eligible} key={item.id} onClick={() => {setSelected(item.id); requestKey.current = "";}}><View>+{item.additionalGiB}G</View><View className="storage-offer-price">参考 ¥{item.monthlyPrice}/月</View></Button>)}</View>
    {offer && <View className="storage-preview">开通后总空间 <Text>{storageAmount(quota.totalBytes + offer.additionalGiB * 1024 ** 3)}</Text></View>}
    {offer && <View className="storage-copy storage-estimate">{info.remainingMonths ? `按剩余会员期限${info.remainingMonths}个月估算，参考费用 ¥${(offer.monthlyPrice * info.remainingMonths).toFixed(2)}` : "会员有效期未设置或已到期，参考费用待后台确认"}</View>}
    <View className="storage-copy storage-explanation">参考费用按剩余天数每30天向上取整估算。内测由后台处理申请，提交不扣费、不立即增加容量。具体费用、开通时间及有效期会在处理前确认。</View>
    {!info.eligible ? <Button className="storage-primary" onClick={() => void Taro.navigateTo({url: "/packages/membership/index"}).catch(profileFailure)}>先开通或续费会员</Button> : pending ? <View className="storage-pending"><View>已申请增加 {pending.additionalGiB}G，等待处理</View><Button loading={busy} disabled={busy} onClick={() => void cancel()}>取消申请</Button></View> : <Button className="storage-primary" loading={busy} disabled={busy || !offer} onClick={() => void submit()}>提交扩容申请</Button>}
    <View className="storage-title">最近申请</View>
    {!info.requests.length ? <View className="storage-copy">暂无扩容申请</View> : info.requests.map(item => <View className="storage-record" key={item.id}><View><Text>增加 {item.additionalGiB}G</Text><Text className={`storage-status ${item.status}`}>{statusNames[item.status]}</Text></View><View className="storage-copy">{new Date(item.createdAt * 1000).toLocaleDateString()}{item.status === "applied" && item.quotaAfterBytes !== null ? ` · 开通后总空间 ${storageAmount(item.quotaAfterBytes)}` : ""}</View></View>)}
    <View className="storage-copy storage-footer">显示最近20条申请。扩容仅增加存储空间，不改变会员等级和其他权益。上传中的文件会预占空间。</View>
  </View>;
}
