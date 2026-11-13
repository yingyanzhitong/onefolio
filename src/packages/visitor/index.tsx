import {imageUrl} from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Button, Image, View } from "@tarojs/components";
import Taro, { usePullDownRefresh, useRouter, useShareAppMessage, useShareTimeline } from "@tarojs/taro";
import PageState from "../../components/PageState";
import { Contact } from "../../components/home";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import { WechatContactPopup } from "../../components/home/ContactPopup";
import { callPhone, notice, openLocation } from "../../components/home/actions";
import { useHome } from "../../services/home";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./index.scss";

export default function VisitorPersonal() {
  const {params} = useRouter();
  const {home, error, retry} = useHome(params.home);
  const [qr, setQr] = useState(false);
  const refreshing = useRef(false);
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  usePullDownRefresh(() => {refreshing.current = true; retry();});
  useEffect(() => {
    if ((home || error) && refreshing.current) {refreshing.current = false; void Taro.stopPullDownRefresh();}
  }, [home, error]);
  useShareAppMessage(() => ({title: home?.name, path: `/packages/visitor/index?home=${encodeURIComponent(home?.id || "demo")}&isShare=1`}));
  useShareTimeline(() => ({title: home?.name, query: `home=${encodeURIComponent(home?.id || "demo")}&isShare=1`}));
  if (!home) return <PageState error={error} retry={retry} />;
  return <View className="visitor-personal home-template">
    {params.isShare === "1" ? <View className="home-icon-wrap" style={{top: `${2 * status}rpx`}} onClick={() => void Taro.redirectTo({url: `/pages/portfolio/index?home=${encodeURIComponent(home.id)}&isShare=1`})}><Image className="home-icon" src="/static/home-icon.png" /></View> : <View className="back-wrap" style={{top: `${2 * status}rpx`}} onClick={() => void Taro.navigateBack()}><Image className="back-icon" src="/static/common/back-icon.png" /></View>}
    <View style={{height: `${headerHeight}px`}} />
    <Image className="page-bg" mode="widthFix" src="/packages/visitor/static/personal-background.jpg" />
    <View className="about-body">
      <View className="avatar-wrap"><Image className="index-avatar" mode="aspectFill" src={imageUrl(home.logo, 200)} />{![1, 5].includes(home.memberStatus || 0) && <Image className="vip" src="/static/show/vip-icon.png" />}</View>
      <View className="username">{home.name}</View>
      <View className="action-items">
        <View className="action-item" onClick={() => callPhone(home)}><Image src="/static/show/mobile-icon_black.png" /></View>
        <View className="action-item" onClick={() => setQr(true)}><Image src="/static/show/wx-icon_black.png" /></View>
        <View className="action-item" onClick={() => openLocation(home)}><Image src="/static/common/location-icon__white.png" /></View>
        <Button className="action-item share-btn" openType="share"><Image src="/static/show/share-icon_black.png" /></Button>
      </View>
      <View className="content">
        <OriginalFieldRow className="about-wrap" title="我的订单" icon="/static/show/order-icon.png" hideInput bordered onClick={() => notice("订单功能尚未接通")} />
        <OriginalFieldRow className="about-wrap" title="我的预约" icon="/static/show/appoint-icon.png" hideInput bordered onClick={() => void Taro.navigateTo({url:`/packages/booking/my?home=${encodeURIComponent(home.id)}`})} />
        <OriginalFieldRow className="about-wrap" title="我的喜欢" icon="/static/show/like-left.png" hideInput bordered onClick={() => void Taro.navigateTo({url: `/packages/visitor/likes?home=${encodeURIComponent(home.id)}`})} />
      </View>
    </View>
    <View className="personal-footer"><Contact home={home} showContact={false} singleTheme /></View>
    <WechatContactPopup home={home} visible={qr} onClose={() => setQr(false)} profile />
  </View>;
}
