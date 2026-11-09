import { Fragment, useEffect, useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { TemplateProps } from "../types/home";
import {
  BrandHeader,
  Contact,
  Cover,
  HomeVideo,
  MediaImage,
  More,
  Profile,
  SectionTitle,
  ServiceItems,
  SiteNav,
  WorkItems,
} from "../components/home";
import { openWorks } from "../components/home/actions";
export default function Template7({ home }: TemplateProps) {
  const [workHeight, setWorkHeight] = useState<number>();
  useEffect(() => {
    Taro.nextTick(() => Taro.createSelectorQuery().select(".theme-7 .list-wrap .work-item").boundingClientRect(rect => {
      const item = Array.isArray(rect) ? rect[0] : rect;
      if (item?.width) setWorkHeight(Math.round(4 * item.width / 3));
    }).exec());
  }, [home.id, home.works.length]);
  return (
    <>
      <BrandHeader home={home} />
      <View className="template-7">
        <View className="cover-wrap">
          <Cover home={home} dots />
        </View>
        <View
          className={`classify-items ${home.categories.length <= 5 ? "one-line" : "wrap-line"}`}
        >
          {home.categories.map((category, index) => (
            <Fragment key={category.id}>
              <View
                className="classify-item"
                onClick={() => openWorks(category.id, false, home.id)}
              >
                <MediaImage src={category.cover} imageTransform="?imageView2/2/w/500/q/85" />
                <View className="name">{category.name}</View>
              </View>
              {home.categories.length === 2 && index === 0 && (
                <View className="classify-item category-placeholder">
                  <Image
                    className="placeholder"
                    src="/static/worklist/placeholder.png"
                  />
                </View>
              )}
            </Fragment>
          ))}
        </View>
        <SectionTitle
          title={home.workTitle}
          kind="line"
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
        {home.services.length > 0 && (
          <>
            <View className="split" />
            <SectionTitle
              title={home.serviceTitle}
              kind="line"
              onClick={() => openWorks("", true, home.id)}
            />
            <ServiceItems home={home} services={home.services.slice(0, 4)} imageTransform="?imageView2/1/w/800/q/75" imageStyle={{width: "348rpx", height: "348rpx"}} />
            <More onClick={() => openWorks("", true, home.id)} />
          </>
        )}
        {home.videoUrl && (
          <>
            <View className="split" />
            <SectionTitle title="视频" kind="line" />
            <View style={{marginTop: "30rpx"}}><HomeVideo home={home} /></View>
          </>
        )}
      </View>
      <Profile home={home} background />
      <Contact home={home} showSpace />
      <SiteNav home={home} bordered />
      <View className="nav-spacer" />
    </>
  );
}
