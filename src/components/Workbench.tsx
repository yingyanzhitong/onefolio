import {features} from "../config/features";
import {imageUrl} from "../domain/image-url";
import { useRef, useState } from "react";
import { Button, Image, ScrollView, Text, View } from "@tarojs/components";
import Taro, { useDidHide, useLoad, useShareAppMessage } from "@tarojs/taro";
import { api, getAccount, loginWithWechat, session } from "../services/api";
import WorkbenchHeader, {workbenchContentTop} from "./WorkbenchHeader";
import {useAccount} from "../services/use-account";
import {useRefreshOnShow} from "../services/use-refresh-on-show";
import {getCollaborationWorkspaces} from "../services/collaboration";
import {getFollowSummary, type FollowKind, type FollowSummary} from "../services/follows";
import WorkbenchTabbar from "./WorkbenchTabbar";
import ScheduleCalendar from "./ScheduleCalendar";
import { profileFailure } from "../services/profile";
import {beginFirstEntry} from "../services/onboarding";
import {homeShareImage} from "../domain/sharing";
import {APP_NAME} from "../config/brand";
import Agreement from "../packages/account/Agreement";
import {captureInvitation} from "../services/invitation-context";
import WorkbenchShare from "./WorkbenchShare";
import WechatProfileSheet from "../packages/account/WechatProfileSheet";
import SelectionGuide from "./SelectionGuide";
import "../pages/home/original.scss";

const asset = (name: string) => `/static/${name}`;
const followCount = (value?: number) => value === undefined ? "–" : value < 10000 ? String(value)
  : value >= 100000000 ? "1亿+" : `${Math.floor(value / 1000) / 10}万`;
const unavailable = () => void Taro.showToast({ title: "暂不可用", icon: "none" });
const management = [
  ["主页管理", "index/edit.png"], ["作品管理", "index/work-show.png"],
  ["套餐管理", "index/combo-icon.png"], ["访客数据", "index/data.png"],
  ["线上预约", "index/online-appoint.png"],
];
export default function Workbench() {
  const [activeTab, setActiveTab] = useState<"home" | "schedule">("home");
  useLoad(query => {if (query.tab === "schedule" && session()) setActiveTab("schedule"); captureInvitation(query.inviteCode); const owner = session(); if ((!owner?.actorHomeId || owner.actorHomeId === owner.homeId) && beginFirstEntry()) void Taro.redirectTo({url: "/packages/onboarding/index"}).catch(profileFailure);});
  const [account, setAccount] = useAccount();
  const sessionToken = session()?.token || "";
  const authenticated = Boolean(sessionToken);
  const [spaceAccess, setSpaceAccess] = useState({token: "", multiple: false});
  useRefreshOnShow(["collaboration"], async () => {
    const token = session()?.token;
    if (!token) return;
    try {
      const {items} = await getCollaborationWorkspaces();
      if (session()?.token === token) setSpaceAccess({token, multiple: items.length > 1});
    } catch {if (session()?.token === token) setSpaceAccess({token, multiple: false});}
  }, authenticated, sessionToken);
  const hasMultipleSpaces = authenticated && spaceAccess.token === sessionToken && spaceAccess.multiple;
  const limited = account?.workspace?.permission === "limited";
  const ownerWorkspace = !account?.workspace || account.workspace.permission === "owner";
  const membershipExpiresAt = account?.home.membershipExpiresAt;
  const memberStatus = account?.home.memberStatus;
  const showVipEntries = Boolean(account && ownerWorkspace && authenticated &&
    (memberStatus == null ? ["basic", "advanced", "professional", "team"].includes(account.plan) : [1, 2, 3, 4, 6].includes(memberStatus)) &&
    (!membershipExpiresAt || Date.parse(membershipExpiresAt) > Date.now()));
  const [followSummary, setFollowSummary] = useState<{token: string; value: FollowSummary} | null>(null);
  useRefreshOnShow(["follows", "visitor-blocks"], async () => {
    const token = session()?.token;
    if (!token) return;
    const value = await getFollowSummary();
    if (session()?.token === token) setFollowSummary({token, value});
  }, showVipEntries);
  const follows = followSummary?.token === sessionToken ? followSummary.value : undefined;
  const openFollows = (kind: FollowKind) =>
    void Taro.navigateTo({url: `/packages/account/follows?kind=${kind}`}).catch(profileFailure);
  const availableManagement = limited ? management.filter(([name]) => ["作品管理", "套餐管理"].includes(name)) : management;
  const [scrolling, setScrolling] = useState(false);
  const [sharing, setSharing] = useState(false);
  const publishing = useRef(false);
  const webClientBusy = useRef(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [selectionGuideUrl, setSelectionGuideUrl] = useState("");
  const [selectionGuideOpen, setSelectionGuideOpen] = useState(false);
  const [accepted, setAccepted] = useState(false), [agreementTips, setAgreementTips] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const loginBusy = useRef(false);
  async function openSelectionGuide(selection = false) {
    if (webClientBusy.current) return;
    webClientBusy.current = true;
    const token = session()?.token;
    try {
      const {url} = await api<{url: string}>("/v1/me/web-client");
      if (session()?.token === token) {setSelectionGuideUrl(selection ? `${url.split("#")[0]}#/home/select` : url); setSelectionGuideOpen(true);}
    } catch (failure) {profileFailure(failure);}
    finally {webClientBusy.current = false;}
  }
  useDidHide(() => {setShareOpen(false); setSelectionGuideOpen(false);});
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
  const login = async () => {
    if (loginBusy.current) return;
    const signedIn = Boolean(session());
    if (!signedIn && !accepted) {
      setAgreementTips(true);
      void Taro.showToast({title: "请先阅读并同意用户条款和隐私政策", icon: "none"});
      return;
    }
    loginBusy.current = true; setLoggingIn(true);
    try {
      if (!signedIn) await loginWithWechat();
      const value = await getAccount(signedIn);
      setAccount(value);
      if ((!value.workspace || value.workspace.permission === "owner") && (!value.home.logo || !value.home.name.trim()))
        setProfileOpen(true);
    } catch (failure) {profileFailure(failure);}
    finally {loginBusy.current = false; setLoggingIn(false);}
  };
  const openVisitors = () => authenticated ? void Taro.navigateTo({url: "/pages/visitors/index"}) : login();
  const openManagement = () => account ? void Taro.navigateTo({url: "/pages/home-manage/index"}) : login();
  const openServices = () => account ? void Taro.navigateTo({url: "/packages/services/index"}) : login();
  const openOverview = () => {
    if (!account) return login();
    if (limited) return;
    if (ownerWorkspace && (!account.home.logo || !account.home.name.trim())) {setProfileOpen(true); return;}
    void Taro.navigateTo({url: "/packages/media/overview"});
  };
  const openWorks = () => account ? void Taro.navigateTo({url: "/packages/works/manage"}).catch(profileFailure) : login();
  const createWork = () => account ? void Taro.navigateTo({url: "/packages/works/create"}).catch(profileFailure) : login();
  const createSchedule = () => {
    if (!account) return login();
    setActiveTab("schedule");
    void Taro.navigateTo({url: "/packages/schedule/edit"}).catch(profileFailure);
  };
  const openCard = () => account ? void publishForShare("/packages/sharing/card") : login();
  const openInvite = () => account ? void Taro.navigateTo({url: "/packages/membership/invite"}).catch(profileFailure) : login();
  const plan = account ? ({basic: "初级版VIP", advanced: "高级版VIP", professional: "专业版VIP", team: "团队版VIP"}[account.plan] || "未开通VIP") : authenticated ? "会员信息待加载" : "未开通VIP";
  const vipIcon = account ? ({basic: "reference/vip-basic.png", advanced: "reference/vip-advanced.png", professional: "reference/vip-professional.png", team: "common/team-vip.png"}[account.plan] || "reference/vip-unopened.png") : "reference/vip-unopened.png";
  return <View className="original-workbench">
    <WorkbenchHeader account={account} hasMultipleSpaces={hasMultipleSpaces} scrolling={activeTab === "home" && scrolling} onLogin={login} />
    <ScrollView className="workbench-scroll" scrollY onScroll={event => setScrolling(event.detail.scrollTop > 10)} style={{top: `${workbenchContentTop()}px`, visibility: activeTab === "home" ? "visible" : "hidden", pointerEvents: activeTab === "home" ? "auto" : "none"}}>
    <View className="m-index">
      <View className={`user-info ${account ? "" : "is-logged-out"}`}>
        <View className="user-baseinfo" onClick={openOverview}>
          <View className="m-avatar"><Image className="avatar" mode="aspectFill" src={imageUrl(home?.logo || asset("reference/default-avatar.png"), 200)} /></View>
          <View className="user-content"><View className="user-name-row"><View className="name">{home?.name || (authenticated ? "资料待加载" : "未登录")}</View>{hasMultipleSpaces && <Button className="user-switch-space" aria-label="切换空间" onClick={event => {event.stopPropagation(); void Taro.navigateTo({url: "/packages/collaboration/workspaces"}).catch(profileFailure);}}><Image className="switch-space-icon" src={asset("common/switch-space-sort.png")} /></Button>}</View><View className="label"><Image src={asset(vipIcon)} mode="aspectFill" style={{width: "30rpx", height: "30rpx", marginRight: "6rpx"}} />{plan}<Image className="arrow-icon" src={asset("common/arrow-icon.png")} /></View></View>
          <View className="user-index_entry">{account ? limited ? "协作账号" : "个人中心" : authenticated ? "刷新资料" : "点击登录"}<Image src={asset("index/arraw-back.png")} /></View>
        </View>
        {!limited && <View className={`user-work ${showVipEntries ? "has-follows" : ""}`}>
          <View className="data-item" onClick={openVisitors}>浏览量<Image className="jump-icon" src={asset("common/jump-icon.png")} /></View>
          <View className="data-item" onClick={openHome}>作品<Image className="jump-icon" src={asset("common/jump-icon.png")} /></View>
          {showVipEntries && <>
            <Button className="data-item follow-entry" aria-label={`关注${follows?.followingCount ?? ""}`} onClick={() => openFollows("following")}>
              关注<Text className="follow-count">{followCount(follows?.followingCount)}</Text><Image className="jump-icon" src={asset("common/jump-icon.png")} />
            </Button>
            <Button className="data-item follow-entry" aria-label={`粉丝${follows?.followerCount ?? ""}`} onClick={() => openFollows("followers")}>
              粉丝<Text className="follow-count">{followCount(follows?.followerCount)}</Text><Image className="jump-icon" src={asset("common/jump-icon.png")} />
            </Button>
          </>}
          <Image className="code-icon" src={asset("index/code-icon.png")} onClick={openCard} />
        </View>}
        {account && !limited ? <View className="my-btns"><View className="my-index" onClick={openHome}>我的主页</View><View className="share-btn" onClick={() => setShareOpen(true)}><Image src={asset("share-icon__white.png")} /><Text className="txt">分享主页</Text></View></View> : limited ? null : authenticated ? <Button className="global-btn home-account-retry" loading={loggingIn} disabled={loggingIn} onClick={login}>重新加载账号资料</Button> : <><Button className="global-btn home-login-button" loading={loggingIn} disabled={loggingIn} onClick={login}>登录/注册</Button><Agreement accepted={accepted} tips={agreementTips} onChange={value => {setAccepted(value); if (value) setAgreementTips(false);}} /></>}
      </View>
      {!limited && <View className="step-to" onClick={() => void Taro.navigateTo({url: "/packages/guide/index"})}><Image className="guide-img" src={asset("reference/guide.png")} /><View className="step-txt">仅需3步，轻松打造品牌主页</View><Image className="arrow-icon" src={asset("index/arraw-back.png")} /></View>}
      <View className="actions"><View className="action-title">管理</View><View className="actions-wrap action-manage">{availableManagement.map(([name, icon], index) => <View className={`action-item ${index > 3 ? "mgt30" : ""}`} key={name} onClick={name === "访客数据" ? openVisitors : name === "主页管理" ? openManagement : name === "作品管理" ? openWorks : name === "套餐管理" ? openServices : name === "线上预约" ? () => account ? void Taro.navigateTo({url:"/packages/booking/manage"}).catch(profileFailure) : login() : unavailable}><Image mode="heightFix" src={asset(icon)} /><Text className="action-name">{name}</Text></View>)}</View></View>
      {!limited && <View className="actions"><View className="action-title">工具</View><View className="actions-wrap action-tools">
        {features.desktopClient && <View className="action-item" onClick={() => account ? void Taro.navigateTo({url: "/packages/tools/desktop"}).catch(profileFailure) : login()}><Image mode="heightFix" src={asset("index/pc-tool.png")} /><Text className="action-name">电脑端</Text></View>}
        {!limited && <View className="action-item" onClick={() => account ? void openSelectionGuide() : login()}><Image mode="heightFix" src={asset("index/pc-tool.png")} /><Text className="action-name">Web端</Text></View>}
        {!limited && <View className="action-item" onClick={() => account ? void openSelectionGuide(true) : login()}><Image mode="heightFix" src={asset("reference/selection.png")} /><Text className="action-name">在线选片</Text></View>}
        {showVipEntries && <View className="action-item" onClick={() => void Taro.navigateTo({url: "/packages/collaboration/index"}).catch(profileFailure)}><Image mode="heightFix" src={asset("index/more-people.png")} /><Text className="action-name">多人管理</Text></View>}
        {ownerWorkspace && account?.role === "admin" && <View className="action-item" onClick={() => void Taro.navigateTo({url: "/packages/tools/accounts"}).catch(profileFailure)}><Image mode="heightFix" src={asset("reference/workbench-user.png")} /><Text className="action-name">账号管理</Text></View>}
      </View></View>}
      {!limited && <View className="m-module" onClick={openInvite}><Image className="guide-icon" src={asset("reference/share-icon.png")} /><Text className="info">推荐好友</Text><View className="send-vip">得会员</View><Image className="arrow" src={asset("index/arraw-back.png")} /></View>}
    </View>
    </ScrollView>
    <ScheduleCalendar active={activeTab === "schedule"} />
    {!shareOpen && <WorkbenchTabbar current={activeTab} authenticated={authenticated} onLogin={login} onCreateSchedule={createSchedule} onCreate={createWork} onTabChange={setActiveTab} />}
    {shareOpen && account && <WorkbenchShare account={account} publishing={sharing} onPublish={destination => void publishForShare(destination)} onClose={() => setShareOpen(false)} />}
    {profileOpen && account && <WechatProfileSheet key={account.home.id} account={account} onClose={() => setProfileOpen(false)} onSaved={value => {setAccount(value); setProfileOpen(false);}} />}
    <SelectionGuide url={selectionGuideUrl} visible={selectionGuideOpen} onClose={() => setSelectionGuideOpen(false)} />
  </View>;
}
