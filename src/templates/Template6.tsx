import { Image, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import Taro from "@tarojs/taro";
import type { TemplateProps } from "../types/home";
import {
  BrandHeader,
  Contact,
  Cover,
  HomeVideo,
  More,
  Profile,
  SectionTitle,
  ServiceItems,
  SiteNav,
  WorkItems,
} from "../components/home";
import { openWorks } from "../components/home/actions";
export default function Template6({ home }: TemplateProps) {
  const [workHeight, setWorkHeight] = useState<number>();
  useEffect(() => {
    Taro.nextTick(() => Taro.createSelectorQuery().select(".theme-6 .list-wrap .work-item").boundingClientRect(rect => {
      const item = Array.isArray(rect) ? rect[0] : rect;
      if (item?.width) setWorkHeight(Math.round(4 * item.width / 3));
    }).exec());
  }, [home.id, home.works.length]);
  return (
    <View className="module-6">
      <View className="box">
        <BrandHeader home={home} title="" dark overlay backIcon="/static/common/back-icon.png" />
        <View className="swiper-container">
          <Cover home={home} fade />
          <View className="classify-mask" />
          <View className="bottom-info">
            <View className="index-name">{home.name}</View>
            <Image
              className="down-icon"
              src="/static/index/down-icon.png"
            />
          </View>
        </View>
        <View id="template6-works">
          <SectionTitle
            title={home.workTitle}
            kind="dark"
            onClick={() => openWorks("", false, home.id)}
          />
          <WorkItems
            home={home}
            works={home.works.slice(0, 6)}
            imageTransform="?imageView2/0/w/500/q/75"
            imageStyle={{display: "block", ...(workHeight ? {height: `${workHeight}px`} : {})}}
            listClass="list-wrap"
            itemClass="work-item item"
            nameClass="name center"
          />
          <More onClick={() => openWorks("", false, home.id)} />
        </View>
        <View className="split-block mgtop mgbottom" />
        {home.services.length > 0 && (
          <>
            <View className="title" onClick={() => openWorks("", true, home.id)}>
              <View className="title-text">{home.serviceTitle}</View>
              <Image className="arrow-back" src="/static/index/jump-icon.png" />
            </View>
            <ServiceItems
              home={home}
              services={home.services.slice(0, 4)}
              listClass="list-wrap"
              itemClass="combo-item item"
              imageTransform="?imageView2/1/w/800/q/75"
              imageStyle={{height: "348rpx", borderRadius: "2rpx"}}
            />
            <More onClick={() => openWorks("", true, home.id)} />
            <View className="split-block mgtop" />
          </>
        )}
        {home.videoUrl && (
          <View style={{marginBottom: "100rpx"}}>
            <SectionTitle title="视频" kind="dark" />
            <HomeVideo home={home} dark flush />
          </View>
        )}
      </View>
      <Profile home={home} />
      <Contact home={home} dark />
      <SiteNav home={home} dark />
      <View className="nav-spacer" />
    </View>
  );
}
