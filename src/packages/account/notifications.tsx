import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect, useRef, useState} from "react";
import {Button, Image, ScrollView, Text, View} from "@tarojs/components";
import Taro, {useDidShow} from "@tarojs/taro";
import FeedbackSheet from "../../components/FeedbackSheet";
import {useAccount} from "../../services/use-account";
import {session} from "../../services/api";
import {getNotifications, markNotificationsRead, type NotificationItem, type NotificationPage} from "../../services/notifications";
import {profileFailure} from "../../services/profile";
import "./notifications.scss";

const destinations = {membership: "/packages/membership/index", referrals: "/packages/membership/invite", storage: "/packages/membership/storage"};
const followedWorkPath = /^\/packages\/works\/detail\?id=[a-zA-Z0-9_-]{1,100}&home=[a-zA-Z0-9_-]{1,80}$/;
const back = () => void Taro.navigateBack().catch(() => Taro.redirectTo({url: "/pages/home/index"}));
export default function Notifications() {
  const [account] = useAccount();
  const [feedback, setFeedback] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState<NotificationPage | null>(null);
  const [loading, setLoading] = useState(false), [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const mounted = useRef(true);
  const sequence = useRef(0), inFlight = useRef(false), readBusy = useRef(false), identity = useRef("");
  const menu = Taro.getMenuButtonBoundingClientRect(), status = Taro.getWindowInfo().statusBarHeight || 0;
  const headerHeight = menu.bottom + Math.max(menu.top - status, 4);
  async function load(reset = false) {
    const token = session()?.token || "";
    if (!reset && (inFlight.current || !page?.nextBefore)) return;
    const request = ++sequence.current;
    if (token !== identity.current) {identity.current = token; setItems([]); setPage(null);}
    if (!token) {setLoading(false); setError("请先登录后查看通知"); return;}
    inFlight.current = true; setLoading(true); setError("");
    try {
      const next = await getNotifications(reset ? 0 : page!.nextBefore);
      if (request !== sequence.current || token !== session()?.token) return;
      setPage(next);
      setItems(previous => reset ? next.items : [...previous, ...next.items.filter(item => !previous.some(row => row.id === item.id))]);
    } catch (failure) {if (request === sequence.current) setError((failure as Error).message || "通知加载失败，请重试");}
    finally {if (request === sequence.current) {inFlight.current = false; setLoading(false);}}
  }
  useEffect(() => () => {mounted.current = false; sequence.current++;}, []);
  useRefreshOnShow([], () => load(true));
  async function read(item?: NotificationItem) {
    if (readBusy.current || !page) return;
    readBusy.current = true; setReading(true);
    const token = session()?.token;
    const throughId = page.throughId;
    try {
      if (!item?.readAt) {
        const summary = await markNotificationsRead(item ? {id: item.id} : {throughId});
        if (!mounted.current || token !== session()?.token) return;
        sequence.current++; inFlight.current = false; setLoading(false);
        setPage(current => current && {...current, ...summary});
        setItems(previous => previous.map(row => (item ? row.id === item.id : row.id <= throughId) ? {...row, readAt: row.readAt || Math.floor(Date.now() / 1000)} : row));
      }
      if (item?.path && (followedWorkPath.test(item.path) || /^\/(packages\/(selection|schedule|membership)\/|pages\/(home|visitors)\/|packages\/visitor\/likes)/.test(item.path))) await Taro.navigateTo({url: item.path});
      else if (item?.destination) await Taro.navigateTo({url: destinations[item.destination]});
    } catch (failure) {profileFailure(failure);}
    finally {readBusy.current = false; if (mounted.current) setReading(false);}
  }
  return <View className="notifications-page">
    <View className="notifications-header" style={{height: `${headerHeight}px`}}>
      <Button className="notification-back" aria-label="返回" style={{top: `${menu.top + menu.height / 2 - 22}px`}} onClick={back}><Image src="/static/common/back-icon.png" /></Button>
      <Text style={{top: `${menu.top + menu.height / 2}px`}}>通知</Text>
    </View>
    <ScrollView className="notifications-scroll" scrollY style={{top: `${headerHeight}px`}} refresherEnabled={Boolean(session())} refresherTriggered={loading && items.length > 0}
      onRefresherRefresh={() => void load(true)} onScrollToLower={() => void load()}>
      {session() && <View className="notification-member" onClick={() => void Taro.navigateTo({url: "/packages/membership/index"})}><View><Text>{account && account.home.memberStatus !== 0 ? ({basic: "初级版VIP", advanced: "高级版VIP", professional: "专业版VIP"}[account.plan] || "会员中心") : "会员中心"}</Text><View>查看套餐与会员权益</View></View><Text>会员中心 ›</Text></View>}
      {page && <View className="notification-toolbar"><Text>{page.unreadCount ? `${page.unreadCount}条未读` : "全部消息已读"}</Text><Button disabled={reading || page.unreadCount === 0} loading={reading} onClick={() => void read()}>全部已读</Button></View>}
      {items.map(item => <View className={`notification-item ${item.readAt ? "is-read" : "is-unread"}`} key={item.id} data-id={item.id} onClick={() => void read(item)}>
        <View className="notification-title">{!item.readAt && <View className="unread-dot" />}<Text>{item.title}</Text></View>
        <View className="notification-content">{item.content}</View>
        <View className="notification-footer"><Text>{new Date(item.createdAt * 1000).toLocaleString("zh-CN", {hour12: false})}</Text><Text>{item.readAt ? "已读" : "未读"}{(item.destination || item.path) ? " · 查看详情" : ""}</Text></View>
      </View>)}
      {error && <View className="notification-state"><Text>{error}</Text><Button onClick={() => session() ? void load(true) : back()}>{session() ? "重试" : "返回登录"}</Button></View>}
      {loading && <View className="notification-state">加载中…</View>}
      {!loading && !error && items.length === 0 && <View className="notification-state">暂无通知</View>}
      {!loading && !error && items.length > 0 && <View className="notification-state">{page?.nextBefore ? "上拉加载更多" : "已显示全部通知"}</View>}
      {session() && <Button className="notification-feedback" onClick={() => setFeedback(true)}>反馈</Button>}
    </ScrollView>
    <FeedbackSheet visible={feedback} accountId={account?.home.id} onClose={() => setFeedback(false)} />
  </View>;
}
