import {imageUrl} from "../domain/image-url";
import { useEffect, useState } from "react";
import { Button, Image, View } from "@tarojs/components";
import {session, type Account} from "../services/api";
import {APP_NAME} from "../config/brand";
import {membershipLabel} from "../domain/membership";
import "./WorkbenchDrawer.scss";
type Action = "overview" | "member" | "storage" | "help" | "feedback" | "invite" | "about" | "spaces";
export default function WorkbenchDrawer({visible, account, hasMultipleSpaces = false, onClose, onAction}: {visible: boolean; account: Account | null; hasMultipleSpaces?: boolean; onClose: () => void; onAction: (action: Action) => void}) {
  const [rendered, setRendered] = useState(visible);
  useEffect(() => {
    if (visible) {setRendered(true); return;}
    const timer = setTimeout(() => setRendered(false), 300);
    return () => clearTimeout(timer);
  }, [visible]);
  if (!rendered) return null;
  const authenticated = Boolean(session());
  const limited = account?.workspace?.permission === "limited";
  const plan = account && account.home.memberStatus !== 0 ? ({basic: "初级版VIP", advanced: "高级版VIP", professional: "专业版VIP", team: "团队版VIP"}[account.plan] || "未开通VIP") : authenticated && !account ? "会员信息待加载" : "未开通VIP";
  function row(action: Action, title: string, icon?: string, extra?: string) {
    return <View className="horitical-wrap" key={action}><View className="horitical-item" onClick={() => onAction(action)}>
      {title && <View className="horitical-item__left">{icon && <Image className="icon" mode="widthFix" src={icon} />}{title}</View>}
      <View className="horitical-item__right">
        {action === "feedback" && <View className="custom-icon"><Image mode="widthFix" src="/static/reference/message.png" />反馈</View>}
        {extra && <View className="label">{extra}</View>}
        <Image className="jump-icon" src="/static/common/jump-icon.png" />
      </View>
    </View></View>;
  }
  return <View className={`workbench-drawer slide-left__${visible ? "enter" : "leave"}`}>
    <View className="popup-mask" style={{zIndex: 99998}} catchMove onClick={onClose} />
    <View className="m-popup__wrapper left" style={{zIndex: 99999}}>
      <View className="m-left-content">
        <View className="user-baseinfo" onClick={() => {if (!limited) onAction("overview");}}>
          <View className="m-avatar"><Image className="avatar" mode="aspectFill" src={imageUrl(account?.home.logo || "/static/reference/default-avatar.png", 200)} /></View>
          <View className="user-content"><View className="drawer-name-row"><View className="name">{account?.home.name || (authenticated ? "资料待加载" : "游客")}</View>{authenticated && hasMultipleSpaces && <Button className="drawer-switch-space" aria-label="切换空间" onClick={event => {event.stopPropagation(); onAction("spaces");}}><Image className="switch-space-icon" src="/static/common/switch-space-sort.png" /></Button>}</View>{!authenticated && <View className="label">点击登录</View>}</View>
        </View>
        {!limited && <View className="vip-info" onClick={() => onAction("member")}>
          <View className="vip-info__wrap"><View className="vip-info__left"><View className="name">{plan}</View><View className="dateline">{account ? membershipLabel(account.plan, account.home) : "开通会员解锁专属服务"}</View></View><View className="btn">会员中心</View></View>
          <View className="label-info">服务低至20.7元/月起<Image src="/static/common/arrow-icon.png" /></View>
        </View>}
        <View className="action-list">
          {account && !limited && row("storage", "存储空间", "/static/index/data.png")}
          {row("help", "帮助中心", "/static/common/help-icon.png")}
          {!limited && row("feedback", "")}
          {account && !limited && row("invite", "推荐好友", "/static/reference/workbench-invite.png", "得会员")}
          {row("about", `关于${APP_NAME}`, "/static/reference/workbench-about.png")}
        </View>
      </View>
    </View>
  </View>;
}
