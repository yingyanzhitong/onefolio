import { useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { getAccount, session, type Account } from "../../services/api";
import WorkbenchDrawer from "../../components/WorkbenchDrawer";
import WorkbenchTabbar from "../../components/WorkbenchTabbar";
import {APP_NAME} from "../../config/brand";
import FeedbackSheet from "../../components/FeedbackSheet";
import "./original.scss";

const unavailable = () => void Taro.showToast({title: "暂不可用", icon: "none"});
const login = () => void Taro.navigateTo({url: "/packages/account/login-select"});
export default function Messages() {
  const [account, setAccount] = useState<Account | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const openFeedback = () => account ? setFeedbackOpen(true) : login();
  const window = Taro.getWindowInfo(), menu = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(menu.top - status, 4) + menu.height + 4;
  useDidShow(() => {
    if (session()) void getAccount().then(setAccount).catch(() => setAccount(null));
    else setAccount(null);
  });
  const plan = account ? ({basic: "初级版VIP", advanced: "高级版VIP", professional: "专业版VIP", team: "团队版VIP"}[account.plan] || "未开通VIP") : "未开通VIP";
  return <View className="original-messages">
    <View className="p-msg" style={{paddingTop: `${headerHeight}px`}}>
      <View className="m-header" style={{paddingTop: `${status}px`, height: `${headerHeight}px`}}>
        <Image className="custom-icon" src="/static/msg/epsa-icon.png" onClick={() => setDrawer(true)} />
        <View className="title" style={{top: `${menu.top + menu.height / 2}px`}}>消息</View>
      </View>
      <View className="vip-info" onClick={account ? () => void Taro.navigateTo({url:"/packages/membership/index"}) : login}><View className="vip-info__wrap">
        <View className="vip-info__left"><View className="name">{plan}</View><View className="dateline">开通会员解锁专属服务</View></View>
        <Image className="vip-icon" src="/static/common/vip-bg.png" /><View className="btn">会员中心</View>
      </View></View>
    </View>
    {account && <View className="msg-list"><View className="msg-item border-bottom" onClick={unavailable}>
      <View className="msg-icon"><Image src="/static/reference/message-notice.png" /></View>
      <View className="msg-info"><View className="msg-title">系统通知</View><View className="msg-desc">欢迎使用{APP_NAME}</View></View>
    </View></View>}
    <View className="contact-us feedback-entry" onClick={openFeedback}>反馈</View>
    <WorkbenchTabbar current="messages" authenticated={Boolean(account)} onLogin={login} onManage={() => void Taro.navigateTo({url: "/pages/home-manage/index"})} onCreate={() => void Taro.navigateTo({url: "/packages/works/create"})} />
    <FeedbackSheet visible={feedbackOpen} accountId={account?.home.id} onClose={() => setFeedbackOpen(false)} />
    <WorkbenchDrawer visible={drawer} account={account} onClose={() => setDrawer(false)} onAction={action => {if (!account && ["overview", "member", "account", "invite", "storage", "feedback"].includes(action)) login(); else if(action==="feedback") {setDrawer(false);openFeedback();} else if(action==="member" || action==="invite" || action==="storage") {setDrawer(false);void Taro.navigateTo({url:`/packages/membership/${action === "member" ? "index" : action}`});} else unavailable();}} />
  </View>;
}
