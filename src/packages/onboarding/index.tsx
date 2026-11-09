import {imageUrl} from "../../domain/image-url";
import {useEffect, useState} from "react";
import {Image, Swiper, SwiperItem, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import {getHomeIntroduction, type HomeIntroduction} from "../../services/onboarding";
import {profileFailure} from "../../services/profile";
import {APP_NAME} from "../../config/brand";
import "./index.scss";

export default function HomeIntroductionPage() {
  const [items, setItems] = useState<HomeIntroduction[] | null>(null);
  const [current, setCurrent] = useState(0), [error, setError] = useState(""), [attempt, setAttempt] = useState(0);
  const status = Taro.getWindowInfo().statusBarHeight || 0, menu = Taro.getMenuButtonBoundingClientRect();
  const height = status + 2 * Math.max(menu.top - status, 4) + menu.height + 4;
  useEffect(() => {
    let mounted = true;
    void Taro.hideHomeButton().catch(() => {});
    setError("");
    void getHomeIntroduction().then(value => {if (mounted) setItems(value);}).catch(failure => {if (mounted) setError(failure.message);});
    return () => {mounted = false;};
  }, [attempt]);
  return <View className="onboarding-page">
    <View className="m-header m-header__center" style={{height: `${height}px`, paddingTop: `${status}px`}}><View className="title" style={{top: `${menu.top + menu.height / 2}px`}}>{APP_NAME}</View></View>
    {items === null ? <PageState error={error} retry={() => setAttempt(value => value + 1)} /> : <View className="p-introduce" style={{paddingTop: `${height + 96}px`}}>
      <Swiper className="m-swiper" onChange={event => setCurrent(event.detail.current)}>
        {items.map((item, index) => <SwiperItem className="swiper-item" key={index}><View className="title">{item.title}</View><View className="onboarding-image"><Image className="render-image" style={{margin: "70rpx 0 0 0", width: "560rpx", height: "674rpx"}} src={imageUrl(item.img, "?imageView2/1/w/700/q/85")} mode="aspectFill" /></View><View className="sub-title">{item.subTitle}</View></SwiperItem>)}
      </Swiper>
      {items.length > 1 && <View className="indicator-dots">{items.map((_, index) => <View className={`indicator-dot${current === index ? " active-dot" : ""}`} key={index} />)}</View>}
      <View className="global-btn" onClick={() => void Taro.navigateTo({url: "/pages/home/index"}).catch(profileFailure)}>开启我的主页</View>
    </View>}
  </View>;
}
