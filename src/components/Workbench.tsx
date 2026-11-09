import {imageUrl} from "../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Button, Image, ScrollView, Text, View } from "@tarojs/components";
import { Notice, Message } from "@nutui/icons-react-taro";
import Taro, { useDidHide, useDidShow, useLoad, usePageScroll, useShareAppMessage } from "@tarojs/taro";
import { api, getAccount, loginWithWechat, session, type Account } from "../services/api";
import WorkbenchDrawer from "./WorkbenchDrawer";
import WorkbenchTabbar from "./WorkbenchTabbar";
import { exampleImage, getExamples } from "../services/examples";
import type { ExampleEntry } from "../types/example";
import { profileFailure } from "../services/profile";
import {beginFirstEntry} from "../services/onboarding";
import {homeShareImage} from "../domain/sharing";
import {APP_NAME} from "../config/brand";
import FeedbackSheet from "./FeedbackSheet";
import Agreement from "../packages/account/Agreement";
import {captureInvitation} from "../services/invitation-context";
import WorkbenchShare from "./WorkbenchShare";
import "../pages/home/original.scss";

const asset = (name: string) => `/static/${name}`;
const unavailable = () => void Taro.showToast({ title: "暂不可用", icon: "none" });
const management = [
  ["主页管理", "index/edit.png"], ["作品管理", "index/work-show.png"],
  ["套餐管理", "index/combo-icon.png"], ["访客数据", "index/data.png"],
  ["档期管理", "index/schedule.png"], ["线上预约", "index/online-appoint.png"],
];
export default function Workbench() {
  useLoad(query => {captureInvitation(query.inviteCode); if (beginFirstEntry()) void Taro.redirectTo({url: "/packages/onboarding/index"}).catch(profileFailure);});
  const [account, setAccount] = useState<Account | null>(null);
  const [scrolling, setScrolling] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [examples, setExamples] = useState<ExampleEntry[]>([]);
  const [sharing, setSharing] = useState(false);
  const publishing = useRef(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [accepted, setAccepted] = useState(false), [agreementTips, setAgreementTips] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const loginBusy = useRef(false);
  useDidHide(() => setShareOpen(false));
  useEffect(() => {
    let mounted = true;
    void getExamples().then(value => {if (mounted) setExamples(value.items);}).catch(() => {});
    return () => {mounted = false;};
  }, []);
  const window = Taro.getWindowInfo();
  const menu = Taro.getMenuButtonBoundingClientRect();
  usePageScroll(({ scrollTop }) => setScrolling(scrollTop > 10));
  useDidShow(() => {
    if (session()) void getAccount().then(setAccount).catch(() => setAccount(null));
    else setAccount(null);
  });
  const home = account?.home;
  const openHome = () => void Taro.navigateTo({ url: `/pages/portfolio/index?home=${encodeURIComponent(home?.id || "demo")}${account ? "&ownerPreview=1" : ""}` });
  async function publishForShare(destination?: "/packages/sharing/card" | "/packages/sharing/poster") {
    if (!account || publishing.current) return;
    if (account.published) {
      if (destination) {setShareOpen(false); await Taro.navigateTo({url: destination}).catch(profileFailure);}
      return;
    }
    publishing.current = true; setSharing(true);
    try {
      const answer = await Taro.showModal({title: "公开个人主页", content: "公开后，收到分享的访客可以浏览你的主页和公开作品。是否继续？", confirmText: "公开主页"});
      if (!answer.confirm) return;
      await api("/v1/me/home", "PATCH", {published: true});
      setAccount(await getAccount());
      if (destination) {setShareOpen(false); await Taro.navigateTo({url: destination});}
      else void Taro.showToast({title: "主页已公开，请再次点击分享", icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {publishing.current = false; setSharing(false);}
  }
  useShareAppMessage(() => ({
    title: home?.name || APP_NAME,
    imageUrl: homeShareImage(home || null),
    path: home
      ? `/pages/portfolio/index?home=${encodeURIComponent(home.id)}&isShare=1`
      : "/pages/home/index",
  }));
  const login = () => {
    if (loginBusy.current) return;
    if (!accepted) {
      setAgreementTips(true);
      void Taro.showToast({title: "请先阅读并同意用户条款和隐私政策", icon: "none"});
      return;
    }
    loginBusy.current = true; setLoggingIn(true);
    void loginWithWechat().then(() => getAccount()).then(setAccount).catch(profileFailure)
      .finally(() => {loginBusy.current = false; setLoggingIn(false);});
  };
  const openFeedback = () => account ? setFeedbackOpen(true) : login();
  const openVisitors = () => account ? void Taro.navigateTo({url: "/pages/visitors/index"}) : login();
  const openManagement = () => account ? void Taro.navigateTo({url: "/pages/home-manage/index"}) : login();
  const openServices = () => account ? void Taro.navigateTo({url: "/packages/services/index"}) : login();
  const openOverview = () => account ? void Taro.navigateTo({url: "/packages/media/overview"}) : login();
  const openWorks = () => account ? void Taro.navigateTo({url: "/packages/works/manage"}).catch(profileFailure) : login();
  const createWork = () => account ? void Taro.navigateTo({url: "/packages/works/create"}).catch(profileFailure) : login();
  const openExample = (item: ExampleEntry) => void Taro.navigateTo({url: `/pages/portfolio/index?home=${encodeURIComponent(item.homeId)}&isShare=1`}).catch(profileFailure);
  const openCard = () => account ? void publishForShare("/packages/sharing/card") : login();
  const openInvite = () => account ? void Taro.navigateTo({url: "/packages/membership/invite"}).catch(profileFailure) : login();
  const plan = account ? ({basic: "初级版VIP", advanced: "高级版VIP", professional: "专业版VIP", team: "团队版VIP"}[account.plan] || "未开通VIP") : "未开通VIP";
  const vipIcon = account ? ({basic: "reference/vip-basic.png", advanced: "reference/vip-advanced.png", professional: "reference/vip-professional.png", team: "common/team-vip.png"}[account.plan] || "reference/vip-unopened.png") : "reference/vip-unopened.png";
  return <View className="original-workbench">
    <View className="m-index">
      <Image className="header-bg" src={asset("reference/index-bg.png")} style={{height: `${2 * (window.statusBarHeight || 0) + 520}rpx`}} />
      <View className={`m-index-header ${scrolling ? "is-scrolling" : ""}`} style={{paddingTop: `${menu.top}px`, height: `${menu.height}px`, paddingRight: `${menu.width + 20}px`}}>
        <View className="open-icon-wrap" onClick={() => setDrawer(true)}><Image className="open-icon" src={asset("common/espa.png")} /></View>
        <Button className="home-feedback" onClick={openFeedback}><Message size={18} color="#ffffff" /><Text>反馈</Text></Button>
        <Button className="home-notifications" aria-label="通知" onClick={() => void Taro.navigateTo({url: "/pages/messages/index"}).catch(profileFailure)}><Notice size={20} color="#ffffff" /></Button>
      </View>
      <View className="m-index__header" style={{marginTop: `${2 * (window.statusBarHeight || 0)}rpx`}} />
      <View className={`user-info ${account ? "" : "is-logged-out"}`}>
        <View className="user-baseinfo" onClick={openOverview}>
          <View className="m-avatar"><Image className="avatar" mode="aspectFill" src={imageUrl(home?.logo || asset("reference/default-avatar.png"), 200)} /></View>
          <View className="user-content"><View className="name">{home?.name || "未登录"}</View><View className="label"><Image src={asset(vipIcon)} mode="aspectFill" style={{width: "30rpx", height: "30rpx", marginRight: "6rpx"}} />{plan}<Image className="arrow-icon" src={asset("common/arrow-icon.png")} /></View></View>
          <View className="user-index_entry">{account ? "概览" : "点击登录"}<Image src={asset("index/arraw-back.png")} /></View>
        </View>
        <View className="user-work"><View className="data-item" onClick={openVisitors}>浏览量<Image className="jump-icon" src={asset("common/jump-icon.png")} /></View><View className="data-item" onClick={openHome}>作品<Image className="jump-icon" src={asset("common/jump-icon.png")} /></View><Image className="code-icon" src={asset("index/code-icon.png")} onClick={openCard} /></View>
        {account ? <View className="my-btns"><View className="my-index" onClick={openHome}>我的主页</View><View className="share-btn" onClick={() => setShareOpen(true)}><Image src={asset("share-icon__white.png")} /><Text className="txt">分享主页</Text></View></View> : <><Button className="global-btn home-login-button" loading={loggingIn} disabled={loggingIn} onClick={login}>登录/注册</Button><Agreement accepted={accepted} tips={agreementTips} onChange={value => {setAccepted(value); if (value) setAgreementTips(false);}} /></>}
      </View>
      <View className="step-to" onClick={() => void Taro.navigateTo({url: "/packages/guide/index"})}><Image className="guide-img" src={asset("reference/guide.png")} /><View className="step-txt">仅需3步，轻松打造品牌主页</View><Image className="arrow-icon" src={asset("index/arraw-back.png")} /></View>
      <View className="actions"><View className="action-title">管理</View><View className="actions-wrap action-manage">{management.map(([name, icon], index) => <View className={`action-item ${index > 3 ? "mgt30" : ""}`} key={name} onClick={name === "访客数据" ? openVisitors : name === "主页管理" ? openManagement : name === "作品管理" ? openWorks : name === "套餐管理" ? openServices : name === "档期管理" ? () => account ? void Taro.navigateTo({url:"/packages/schedule/index"}) : login() : unavailable}><Image mode="heightFix" src={asset(icon)} /><Text className="action-name">{name}</Text></View>)}</View></View>
      <View className="m-module" onClick={openInvite}><Image className="guide-icon" src={asset("reference/share-icon.png")} /><Text className="info">推荐好友</Text><Text className="send-vip">得会员</Text><Image className="arrow" src={asset("index/arraw-back.png")} /></View>
      <View className="m-recomm"><View className="m-recomm__title">用户案例<View className="view-more" onClick={() => void Taro.navigateTo({url: "/packages/examples/index"})}>查看更多<Image src={asset("index/arraw-back.png")} /></View></View>
        <ScrollView scrollX className="m-recomm__items">{examples.map(item => <View className="m-recomm__item" key={item.id} onClick={() => openExample(item)}>
          <Image src={exampleImage(item.imageUrl, "?imageView2/1/w/500/h/280/q/85")} mode="aspectFill" /><View className="name"><View className="text">{item.homeName}</View></View>
        </View>)}</ScrollView>
      </View>
    </View>
    {!shareOpen && <WorkbenchTabbar current="home" authenticated={Boolean(account)} onLogin={login} onManage={openManagement} onCreate={createWork} />}
    {shareOpen && account && <WorkbenchShare account={account} publishing={sharing} onPublish={destination => void publishForShare(destination)} onClose={() => setShareOpen(false)} />}
    <FeedbackSheet visible={feedbackOpen} accountId={account?.home.id} onClose={() => setFeedbackOpen(false)} />
    <WorkbenchDrawer visible={drawer} account={account} onClose={() => setDrawer(false)} onAction={action => {
      setDrawer(false);
      if (!account && ["overview", "member", "account", "invite", "feedback"].includes(action)) login();
      else if (action === "feedback") openFeedback();
      else if (action === "overview") openOverview();
      else if (action === "member") void Taro.navigateTo({url: "/packages/membership/index"}).catch(profileFailure);
      else if (action === "storage") void Taro.navigateTo({url: "/packages/membership/storage"}).catch(profileFailure);
      else if (action === "invite") openInvite();
      else if (action === "account") void Taro.navigateTo({url: "/packages/account/manage"}).catch(profileFailure);
      else if (action === "help") void Taro.navigateTo({url: "/packages/account/help"}).catch(profileFailure);
      else if (action === "about") void Taro.navigateTo({url: "/packages/account/about"}).catch(profileFailure);
      else unavailable();
    }} />
  </View>;
}
