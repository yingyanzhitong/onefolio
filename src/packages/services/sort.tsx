import { useEffect, useRef, useState } from "react";
import { Image, Label, View, type CommonEvent, type ITouchEvent } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader, MediaImage } from "../../components/home";
import PageState from "../../components/PageState";
import { profileFailure, useAccount } from "../../services/profile";
import { saveServiceOrder } from "../../services/service-packages";
import type { ServicePackage } from "../../types/home";
import "./sort.scss";

export default function ServiceOrder() {
  const {account, error, retry} = useAccount();
  const [items, setItems] = useState<ServicePackage[] | null>(null), [dragged, setDragged] = useState("");
  const gesture = useRef<{id: string; top: number; rowHeight: number} | null>(null), latest = useRef<ServicePackage[]>([]), busy = useRef(false);
  useEffect(() => {if (account && !items) {latest.current = account.home.services; setItems(account.home.services);}}, [account?.home.id]);
  function start(event: ITouchEvent, item: ServicePackage) {
    if (busy.current) return;
    const touch = event.touches[0]; if (!touch) return;
    Taro.createSelectorQuery().select('.service-drag-list').boundingClientRect().select('.service-drag-list .combo-item').boundingClientRect().selectViewport().scrollOffset().exec(values => {
      const [rect, row, scroll] = values; if (!rect || !row?.height) return;
      gesture.current = {id: item.id, top: rect.top + (scroll?.scrollTop || 0), rowHeight: row.height};
      setDragged(item.id); void Taro.vibrateShort().catch(() => {});
    });
  }
  function move(event: CommonEvent) {
    const active = gesture.current, touch = (event as ITouchEvent).touches[0]; if (!active || !touch) return;
    const current = latest.current.findIndex(item => item.id === active.id);
    const target = Math.max(0, Math.min(latest.current.length - 1, Math.floor((touch.pageY - active.top) / active.rowHeight)));
    if (current === target) return;
    const next = [...latest.current]; next.splice(target, 0, next.splice(current, 1)[0]); latest.current = next; setItems(next);
  }
  async function end() {
    if (!gesture.current) return;
    gesture.current = null; setDragged(""); busy.current = true;
    try {await saveServiceOrder(latest.current.map(item => item.id)); void Taro.showToast({title: "排序成功", icon: "none"});}
    catch (failure) {latest.current = account!.home.services; setItems(latest.current); profileFailure(failure);}
    finally {busy.current = false;}
  }
  if (!account || !items) return <PageState error={error} retry={retry} />;
  return <View className="home-template service-order service-page"><BrandHeader home={account.home} title="套餐排序" hideBack={false} />
    <View className="service-drag-list">{items.map(item => <View key={item.id} className={`combo-item ${dragged === item.id ? "dragging" : ""}`} style={{height: "170rpx"}} onLongPress={event => start(event as ITouchEvent, item)} onTouchMove={move} onTouchEnd={() => void end()} onTouchCancel={() => void end()}>
      <View className="combo-img"><MediaImage src={item.cover} imageTransform="?imageView2/1/w/200/q/75" style={{height: "108rpx", width: "114rpx", borderRadius: "8rpx"}} /></View>
      <View className="content"><View className="title">{item.name}</View><View className="price">价格：<Label className="count">{Boolean(item.amount) && <Label>¥</Label>}{item.amount || "价格面议"}</Label></View></View><Image className="sort-icon" src="/static/worklist/sort-icon.png" />
    </View>)}</View><View className="m-waterfall-indicator" />
  </View>;
}
