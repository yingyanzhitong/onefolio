import { useEffect, useRef, useState } from "react";
import { Image, ScrollView, Text, View } from "@tarojs/components";
import Taro, { useRouter, useShareAppMessage } from "@tarojs/taro";
import type { HomePage } from "../../types/home";
import { BrandHeader, MediaImage, SiteNav } from "../../components/home";
import { openBooking, openDetail, openSearch } from "../../components/home/actions";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./services-original.scss";

export default function ServicePortfolio({home, templateId}: {home: HomePage; templateId: number}) {
  const {params} = useRouter();
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState(10);
  const [collapsed, setCollapsed] = useState(false);
  const lastScroll = useRef(0);
  const dark = [1, 6, 8, 10].includes(templateId), tabs = templateId !== 8;
  const categories = home.serviceCategories || [];
  const list = home.services.filter(item => !category || (item.categoryIds?.length ? item.categoryIds : [item.categoryId]).includes(category));
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  useEffect(() => {void Taro.setNavigationBarColor({frontColor: dark ? "#ffffff" : "#000000", backgroundColor: dark ? "#111111" : "#ffffff"});}, [dark]);
  useShareAppMessage(() => ({title: home.name, path: `/pages/services/index?kind=services&home=${encodeURIComponent(home.id)}&isShare=1`}));
  function scroll(top: number) {
    if (top <= 0) setCollapsed(false);
    else if (top - lastScroll.current > 10) setCollapsed(true);
    else if (lastScroll.current - top > 10) setCollapsed(false);
    lastScroll.current = top;
  }
  return <View className={`home-template service-portfolio ${dark ? "dark-page" : ""}`}>
    <BrandHeader home={home} title="" dark={dark} hideBack={params.isShare === "1"} spacer={false} />
    <View className="page-content" style={{paddingTop: `${headerHeight}px`}}>
      {categories.length > 0 && <View className={`classify-wrap ${dark ? "black-theme" : ""}`}>
        <ScrollView scrollX scrollWithAnimation enableFlex className="classify">
          {[{id: "", name: "全部"}, ...categories].map(item => <View className={`classify-item ${category === item.id ? "active" : ""}`} key={item.id} onClick={() => {setCategory(item.id); setLimit(10);}}>{item.name}</View>)}
        </ScrollView>
        <Image className="search-icon" src={`/static/show/search-icon${dark ? "__white" : ""}.png`} onClick={() => openSearch(home.id, true)} />
      </View>}
      <ScrollView scrollY className={`combo-content ${dark ? "dark-theme" : "white-theme"}`} style={dark ? {paddingTop: categories.length ? "84rpx" : "10rpx", height: "100vh"} : {height: `calc(100vh - ${10 + (categories.length ? 102 : 0)}rpx)`}} onScroll={event => scroll(event.detail.scrollTop)} onScrollToLower={() => setLimit(value => Math.min(value + 10, list.length))}>
        <View style={{minHeight: "101%", overflow: "hidden"}}>
          {list.length ? list.slice(0, limit).map(item => <View className="combo-item" key={item.id} onClick={() => openDetail(item.id, "service", home.id)}>
            <MediaImage src={item.cover} imageTransform="?imageView2/1/w/800/q/75" style={{height: "346rpx", width: "100%", borderRadius: "10rpx"}} />
            <View className="shadow" /><View className="combo-name">{item.name}</View>
            <View className="combo-price"><Text className="unit">￥</Text>{item.amount || "价格面议"}</View>
          </View>) : <View className="work-empty"><Image className="media-image" src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关套餐</View></View>}
          <View className="holder" style={{height: Taro.getSystemInfoSync().platform === "ios" ? "184rpx" : "100rpx"}} />
        </View>
      </ScrollView>
    </View>
    {home.bookingEnabled && <View className={`like-icon appoint-icon ${collapsed ? "collapse" : ""}`} onClick={() => openBooking(home.id)}><Image src="/static/show/appoint-icon.png" /><View className="like-txt">预约</View></View>}
    <View className={`like-icon ${collapsed ? "collapse" : ""}`} onClick={() => void Taro.navigateTo({url: `/packages/visitor/index?home=${encodeURIComponent(home.id)}${params.isShare === "1" ? "&isShare=1" : ""}`})}><Image src="/static/brand/user-icon.png" /><View className="like-txt">我的</View></View>
    {tabs && <SiteNav home={home} active="services" dark={dark} bordered={!dark} />}
  </View>;
}
