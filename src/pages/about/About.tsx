import {imageUrl} from "../../domain/image-url";
import {APP_NAME} from "../../config/brand";
import { useEffect, useState } from "react";
import Taro, { useRouter, useShareAppMessage } from "@tarojs/taro";
import { Button, Image, View } from "@tarojs/components";
import { BrandHeader, Contact, SiteNav } from "../../components/home";
import { WechatContactPopup } from "../../components/home/ContactPopup";
import { callPhone, notice, openLocation } from "../../components/home/actions";
import { useHome } from "../../services/home";
import { visitorHomeId } from "../../domain/visitor-route";
import PageState from "../../components/PageState";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./original.scss";
export default function About() {
  const { params } = useRouter();
  const { home, error, retry } = useHome(visitorHomeId(params));
  const [qr, setQr] = useState(false);
  const template = Number(params.template) || home?.templateId || 3;
  const dark = [1, 6, 8, 10].includes(template);
  useEffect(() => {
    if (home) void Taro.setNavigationBarColor({frontColor: dark ? "#ffffff" : "#000000", backgroundColor: dark ? "#111111" : "#ffffff"});
  }, [home, dark]);
  useShareAppMessage(() => ({
    title: home?.name || APP_NAME,
    path: `/pages/about/index?home=${encodeURIComponent(home?.id || "demo")}&isShare=1`,
  }));
  if (!home) return <PageState error={error} retry={retry} />;
  const tabs = template !== 8;
  const window = Taro.getWindowInfo();
  const safeHeight = Math.max(window.screenHeight - (window.safeArea?.bottom ?? window.screenHeight), 0);
  const region = [...new Set((home.district || "").split(",").map(value => value.trim()).filter(value => value && !["北京城区", "市辖区"].includes(value)))];
  const area = (region.length === 3 ? region.slice(1, 3) : region).map(value => value.replace("市", "").replace("区", "")).join(" ");
  const brand = home.brandIntroduction;
  const icon = (light: string, black: string) => dark ? light : black;
  return (
    <View className={`home-template theme-${template} profile-about ${dark ? "dark-theme" : ""}`}>
      <BrandHeader home={home} title={home.menus?.find(menu => menu.kind === "about")?.name || "关于"} dark={dark} hideBack={tabs} />
      <View className="profile-main">
        <View className="avatar-wrap">
          <Image className="avatar" mode="aspectFill" src={imageUrl(home.logo, 200)} />
          {home.memberStatus !== undefined && ![1, 5].includes(home.memberStatus) && <Image className="vip" src="/static/show/vip-icon.png" />}
        </View>
        <View className="profile-name">{home.name}</View>
        {area && <View className="profile-area">{area}</View>}
        {home.synopsis && <View className="synopsis">
          <Image className="quote quote-left" src={`/static/brand/quote-left${dark ? "-dark" : ""}.png`} />
          <View>{home.synopsis}</View>
          <Image className="quote quote-right" src={`/static/brand/quote-right${dark ? "-dark" : ""}.png`} />
        </View>}
        <View className="actions">
          <View className="action" onClick={() => callPhone(home)}><Image src={icon("/static/show/mobile-icon.png", "/static/show/mobile-icon_black.png")} /></View>
          <View className="action" onClick={() => setQr(true)}><Image src={icon("/static/show/wx-icon.png", "/static/show/wx-icon_black.png")} /></View>
          <View className="action" onClick={() => openLocation(home)}><Image src={icon("/static/common/location-icon.png", "/static/common/location-icon__white.png")} /></View>
          <Button className="action share-action" openType="share"><Image src={icon("/static/share-icon__white.png", "/static/show/share-icon_black.png")} /></Button>
        </View>
        <View className="brand-card" onClick={() => void Taro.navigateTo({url: `/pages/brand-article/index?home=${encodeURIComponent(home.id)}${params.isShare ? "&isShare=1" : ""}`})}>
          <Image className="brand-cover" mode="aspectFill" src={imageUrl(brand?.cover || "/static/reference/brand-cover.png", 600)} />
          <View className="brand-mask" />
          <View className="brand-content">
            <View className="brand-card-title">{brand?.title || "品牌介绍"}</View>
            <View className="brand-subtitle">—  {brand?.subtitle || "Brand Introduction"}  —</View>
            <View className="brand-button">即刻查看</View>
          </View>
        </View>
      </View>
      <Contact home={home} showSpace={false} />
      <View style={{height: `${dark ? 144 : 2 * safeHeight + 100}rpx`}} />
      {tabs && <SiteNav home={home} active="about" dark={dark} bordered={!dark} />}
      <WechatContactPopup home={home} visible={qr} onClose={() => setQr(false)} profile />
    </View>
  );
}
