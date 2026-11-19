import {APP_NAME} from "../../config/brand";
import Taro, { useAddToFavorites, useDidShow, usePageScroll, useReady, useRouter, useShareAppMessage, useShareTimeline } from "@tarojs/taro";
import { Image, PageMeta, View } from "@tarojs/components";
import { useEffect, useRef, useState } from "react";
import { HomeTemplate } from "../../templates";
import {
  API_BASE_URL,
  isTemplateId,
  readTemplate,
  useHome,
} from "../../services/home";
import PageState from "../../components/PageState";
import {openBooking} from "../../components/home/actions";
import {PortfolioFollowContext, usePortfolioFollow} from "../../components/home/follow-action";
import { session } from "../../services/api";
import { trackHomeVisit } from "../../services/visitors";
import { homeFavoriteImage, homeFavoriteQuery, homeShareImage } from "../../domain/sharing";
import { visitorHomeId } from "../../domain/visitor-route";
import "./original.scss";
export default function Portfolio() {
  const [collapsed, setCollapsed] = useState(false);
  const lastScroll = useRef(0);
  const handleScroll = (scrollTop: number) => {
    if (scrollTop <= 0) setCollapsed(false);
    else if (scrollTop - lastScroll.current > 10) setCollapsed(true);
    else if (lastScroll.current - scrollTop > 10) setCollapsed(false);
    else return;
    lastScroll.current = scrollTop;
  };
  usePageScroll(({scrollTop}) => handleScroll(scrollTop));
  const router = useRouter();
  const { home, error, retry } = useHome(visitorHomeId(router.params), router.params.ownerPreview === "1");
  const follow = usePortfolioFollow(home?.id, router.params.ownerPreview === "1");
  const value = Number(router.params.template);
  const templateId = isTemplateId(value)
    ? value
    : API_BASE_URL && home
      ? home.templateId
      : readTemplate();
  useShareAppMessage(() => ({
    title: home?.name || APP_NAME,
    imageUrl: homeShareImage(home),
    path: `/pages/portfolio/index?home=${encodeURIComponent(home?.id || "demo")}&isShare=1`,
  }));
  useShareTimeline(() => ({
    title: home?.name || APP_NAME,
    imageUrl: homeShareImage(home),
    query: `home=${encodeURIComponent(home?.id || "demo")}&isShare=1`,
  }));
  useAddToFavorites(() => ({
    title: home?.name || APP_NAME,
    imageUrl: homeFavoriteImage(home),
    query: homeFavoriteQuery(home?.id || "demo", session()?.homeId || Taro.getStorageSync("onefolio.anonymousVisitorId") || ""),
  }));
  const updateNavigationColor = () => {
    if (!home) return;
    const dark = [1, 6, 8, 10].includes(templateId);
    void Taro.setNavigationBarColor({frontColor: dark ? "#ffffff" : "#000000", backgroundColor: dark ? "#111111" : "#ffffff"});
  };
  useReady(updateNavigationColor);
  useDidShow(updateNavigationColor);
  useEffect(() => {
    if (home) {
      void Taro.setNavigationBarTitle({ title: home.name });
      Taro.nextTick(updateNavigationColor);
    }
  }, [home, templateId]);
  useEffect(() => {
    if (home?.visitorAnalyticsEnabled && session()?.homeId !== home.id) void trackHomeVisit(home.id).catch(() => {});
  }, [home?.id, home?.visitorAnalyticsEnabled]);
  return home ? (
    <>
      <PageMeta pageStyle={templateId === 8 ? "overflow:hidden" : ""} />
      <PortfolioFollowContext.Provider value={follow}>
        <HomeTemplate home={home} templateId={templateId} onContentScroll={handleScroll} />
      </PortfolioFollowContext.Provider>
      {home.bookingEnabled && <View className={`like-icon appoint-icon ${collapsed ? "collapse" : ""}`} onClick={() => openBooking(home.id)}><Image src="/static/show/appoint-icon.png"/><View className="like-txt">预约</View></View>}
      {![1, 6, 10].includes(templateId) && <View className={`like-icon ${collapsed ? "collapse" : ""}`} onClick={() => void Taro.navigateTo({url: `/packages/visitor/index?home=${encodeURIComponent(home.id)}${router.params.isShare === "1" ? "&isShare=1" : ""}`})}>
        <Image src="/static/brand/user-icon.png" />
        <View className="like-txt">我的</View>
      </View>}
    </>
  ) : (
    <PageState error={error} retry={retry} />
  );
}
