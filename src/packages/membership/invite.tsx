import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect, useRef, useState} from "react";
import {Button, Text, View} from "@tarojs/components";
import Taro, {usePullDownRefresh, useShareAppMessage} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {APP_NAME} from "../../config/brand";
import {getReferrals, type ReferralInfo} from "../../services/referrals";
import {profileFailure} from "../../services/profile";
import "./invite.scss";

const rewardNames = {welcome: "通过好友邀请注册", registration: "好友完成新用户注册", purchase: "好友开通会员"};
const formatTime = (stamp: number) => new Date((stamp + 8 * 3600) * 1000).toISOString().slice(0, 16).replace("T", " ");

export default function InviteFriends() {
  const [data, setData] = useState<ReferralInfo | null>(null), [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const version = useRef(0), moreBusy = useRef(false);
  async function refresh() {
    const current = ++version.current;
    setError("");
    try {const value = await getReferrals(); if (version.current === current) setData(value);}
    catch (failure) {if (version.current === current) setError((failure as Error).message);}
    finally {void Taro.stopPullDownRefresh();}
  }
  useRefreshOnShow(["referrals"], refresh);
  usePullDownRefresh(() => {void refresh();});
  useEffect(() => () => {version.current++;}, []);
  useShareAppMessage(() => ({
    title: `我正在用「${APP_NAME}」展示品牌主页，你也试试吧`,
    path: `/pages/home/index${data ? `?inviteCode=${data.code}` : ""}`,
    imageUrl: "/static/reference/default-home-share.jpg",
  }));
  async function loadMore() {
    if (!data || moreBusy.current) return;
    const current = version.current;
    moreBusy.current = true; setLoadingMore(true);
    try {
      const next = await getReferrals(data.page + 1);
      if (current === version.current) setData({...next, records: [...data.records, ...next.records.filter(item => !data.records.some(previous => previous.id === item.id))]});
    } catch (failure) {profileFailure(failure);}
    finally {moreBusy.current = false; setLoadingMore(false);}
  }
  if (!data) return <PageState error={error} retry={() => void refresh()} />;
  const pendingMessage = data.membership.active && !data.membership.expiresAt
    ? "会员有效期尚未配置，延期奖励已保留，请通过意见反馈联系我们。"
    : "延期奖励已保留，成为在期会员后自动领取。当前支付尚未开放。";
  return <View className="invite-page">
    <View className="invite-intro"><View className="invite-title">推荐好友，得会员</View><View className="invite-subtitle">邀请新朋友使用{APP_NAME}，双方各得3天</View></View>
    {error && <View className="invite-error" onClick={() => void refresh()}>{error}，点击重试</View>}
    <View className="invite-section"><View className="section-title">我的邀请</View><View className="section-content">
      <View className="invite-stats"><View><View><Text className="count">{data.registered}</Text> 人</View><View className="stat-label">邀请注册</View></View><View><View><Text className="count">{data.purchased}</Text> 人</View><View className="stat-label">开通会员</View></View><View><View><Text className="count">{data.appliedDays}</Text> 天</View><View className="stat-label">奖励已到账</View></View></View>
      {data.pendingDays > 0 && <View className="pending-rewards"><View className="pending-title">另有 {data.pendingDays} 天待领取</View><View>{pendingMessage}</View>{!data.membership.expiresAt && data.membership.active ? <Button className="text-button" openType="feedback">联系反馈</Button> : <View className="text-button" onClick={() => void Taro.navigateTo({url: "/packages/membership/index"}).catch(profileFailure)}>查看会员</View>}</View>}
      <View className="records-link" onClick={() => void Taro.pageScrollTo({selector: "#invite-records", duration: 250}).catch(profileFailure)}>查看奖励明细</View>
    </View></View>
    <View className="invite-section"><View className="section-title">奖励步骤</View><View className="section-content invite-steps"><View>分享邀请卡片给好友</View><View>好友从链接进入，7天内首次完成微信注册</View><View>新用户领3天初级版，邀请人获得3天延期</View><View className="step-note">邀请人需在会员有效期内领取；分享动作本身不发奖。</View></View></View>
    <View className="invite-section"><View className="section-title">活动规则</View><View className="section-content invite-rules">{data.rules.map(rule => <View className="rule-line" key={rule}>{rule}</View>)}<View className="rule-line">新用户以当前小程序的微信账号识别；邀请码仅在本机保留7天，首次有效邀请优先。不同手机或清除缓存后需重新打开链接。</View></View></View>
    <View className="invite-section" id="invite-records"><View className="section-title">奖励明细</View><View className="section-content">
      {data.records.length ? data.records.map(item => <View className="invite-record" key={item.id}><View className="record-info"><View>{rewardNames[item.kind]}</View><View className="record-time">{formatTime(item.createdAt)}</View><View className="record-state">{item.appliedAt ? "已到账" : "待领取"}</View></View><View className="record-days">+{item.days}天</View></View>) : <View className="invite-empty">暂无邀请记录，分享给好友开始邀请吧</View>}
      {data.records.length < data.total && <Button className="more-records" loading={loadingMore} disabled={loadingMore} onClick={() => void loadMore()}>加载更多记录</Button>}
    </View></View>
    <View className="invite-bottom"><Button className="invite-button" openType="share">一键邀请好友</Button></View>
  </View>;
}
