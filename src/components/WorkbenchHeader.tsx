import {useState} from "react";
import {Button, Image, Text, View} from "@tarojs/components";
import {Message, Notice} from "@nutui/icons-react-taro";
import Taro from "@tarojs/taro";
import {session, type Account} from "../services/api";
import {useUnreadCount} from "../services/use-unread-count";
import {profileFailure} from "../services/profile";
import FeedbackSheet from "./FeedbackSheet";
import WorkbenchDrawer from "./WorkbenchDrawer";
import "./WorkbenchHeader.scss";

export function workbenchContentTop() {
  return Taro.getMenuButtonBoundingClientRect().bottom + 12;
}

export default function WorkbenchHeader({account, hasMultipleSpaces = false, scrolling = false, onLogin}: {account: Account | null; hasMultipleSpaces?: boolean; scrolling?: boolean; onLogin: () => void}) {
  const limited = account?.workspace?.permission === "limited";
  const delegated = Boolean(session()?.actorHomeId && session()?.actorHomeId !== session()?.homeId);
  const unread = useUnreadCount(!delegated || Boolean(account && !limited));
  const [drawer, setDrawer] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const menu = Taro.getMenuButtonBoundingClientRect();
  function openFeedback() {
    if (session()) setFeedback(true);
    else onLogin();
  }
  return <View className="workbench-header" style={{height: `${workbenchContentTop()}px`}}>
    <Image className="workbench-background" src="/static/reference/index-bg.png" style={{height: `${(Taro.getWindowInfo().statusBarHeight || 0) + 270}px`}} />
    <View className={`workbench-navigation ${scrolling ? "is-scrolling" : ""}`} style={{paddingTop: `${menu.top}px`, height: `${menu.height}px`, paddingRight: `${menu.width + 20}px`}}>
      <Button className="open-icon-wrap" aria-label="打开菜单" onClick={() => setDrawer(true)}><Image className="open-icon" src="/static/common/espa.png" /></Button>
      {!limited && <Button className="home-feedback" onClick={openFeedback}><Message size={18} color="#ffffff" /><Text>反馈</Text></Button>}
      {!limited && <Button className="home-notifications" aria-label={unread ? `通知，${unread}条未读` : "通知"} onClick={() => session() ? void Taro.navigateTo({url: "/packages/account/notifications"}).catch(profileFailure) : onLogin()}><Notice size={20} color="#ffffff" />{unread > 0 && <View className="notification-badge">{unread > 99 ? "99+" : unread}</View>}</Button>}
    </View>
    <FeedbackSheet visible={feedback} accountId={account?.home.id} onClose={() => setFeedback(false)} />
    <WorkbenchDrawer visible={drawer} account={account} hasMultipleSpaces={hasMultipleSpaces} onClose={() => setDrawer(false)} onAction={action => {
      setDrawer(false);
      if (!session() && !["help", "about"].includes(action)) {onLogin(); return;}
      if (action === "feedback") {openFeedback(); return;}
      const routes = {
        overview: "/packages/media/overview", member: "/packages/membership/index",
        storage: "/packages/membership/storage", invite: "/packages/membership/invite",
        help: "/packages/account/help", about: "/packages/account/about", spaces: "/packages/collaboration/workspaces",
      };
      void Taro.navigateTo({url: routes[action]}).catch(profileFailure);
    }} />
  </View>;
}
