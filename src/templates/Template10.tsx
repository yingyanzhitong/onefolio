import { ScrollView, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { TemplateProps } from "../types/home";
import {
  BrandHeader,
  Contact,
  Cover,
  HomeVideo,
  MediaImage,
  SiteNav,
} from "../components/home";
import { openWorks } from "../components/home/actions";
export default function Template10({ home }: TemplateProps) {
  return (
    <View className="module-10">
      <BrandHeader home={home} title="" dark overlay backIcon="/static/common/back-icon.png" />
      <View className="content">
        <ScrollView className="m-scroll">
        <View className="swiper-wrapper">
          <Cover home={home} className="m-swiper" interval={5000} track shade />
          <View
            className="expore-btn"
            onClick={() =>
              void Taro.pageScrollTo({
                selector: "#template10-works",
                duration: 300,
              })
            }
          >
            即刻探索
          </View>
        </View>
        <View id="template10-works" className="title">
          {home.workTitle}
        </View>
        <View className="sub-title">WORKS DISPLAY</View>
        <View className="classify-list">
          {home.categories.map((category) => (
            <View
              className="classify-item"
              key={category.id}
              onClick={() => openWorks(category.id, false, home.id)}
            >
              <MediaImage src={category.cover} imageTransform="?imageView2/2/w/700/q/75" />
              <View className="classify-name">{category.name}</View>
              <View className="tip">CLASSIFICATION</View>
            </View>
          ))}
        </View>
        {home.videoUrl && <View style={{padding: "0 30rpx 80rpx"}}><HomeVideo home={home} dark flush /></View>}
        <Contact home={home} dark />
        <View className="placeholder" />
        </ScrollView>
      </View>
      <SiteNav home={home} dark />
    </View>
  );
}
