import {orderedWorks} from "../domain/work-order";
import { useEffect, useState } from "react";
import { ScrollView, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import Template8Menu from "../components/home/Template8Menu";
import type { TemplateProps } from "../types/home";
import {
  CategoryTabs,
  BrandHeader,
  Contact,
  Cover,
  HomeVideo,
  MediaImage,
  More,
  Profile,
  ServiceItems,
  WorkItems,
} from "../components/home";
import { openWorks } from "../components/home/actions";
export default function Template8({ home, onContentScroll }: TemplateProps) {
  const [category, setCategory] = useState(home.showAllCategories === false ? home.categories[0]?.id || "" : "");
  const [menu, setMenu] = useState(false);
  const [workHeight, setWorkHeight] = useState<number>();
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  const works = category
    ? orderedWorks(home.works.filter((work) => (work.categoryIds || [work.categoryId]).includes(category)), category)
    : home.works;
  useEffect(() => {
    Taro.nextTick(() => Taro.createSelectorQuery().select(".theme-8 .work-list .work-item").boundingClientRect(rect => {
      const item = Array.isArray(rect) ? rect[0] : rect;
      if (item?.width) setWorkHeight(Math.round(117 * item.width / 175));
    }).exec());
  }, [category, home.id, works.length]);
  const heading = (title: string, en: string) => (
    <>
      <View className="title work-title">{title}</View>
      <View className="title-sub">
        <View className="txt">{en}</View>
      </View>
    </>
  );
  return (
    <>
      <BrandHeader home={home} title="" dark spacer={false} />
      <View className="module8-header" style={{paddingTop: `${headerHeight}px`}}>
        <View className="open-icon-wrap" onClick={() => setMenu(true)}>
          <MediaImage className="open-icon" src="/static/common/espa.png" />
        </View>
        <View className="module8-header-title">{home.name}</View>
      </View>
      <View className="container">
        <ScrollView scrollY enhanced showScrollbar={false} className="content m-scroll" onScroll={event => onContentScroll?.(event.detail.scrollTop)}>
          <View style={{height: `calc(${headerHeight}px + 64rpx)`}} />
          <View className="swiper-content">
            <Cover home={home} dots />
          </View>
          {heading(home.workTitle, "Works")}
          <CategoryTabs
            home={home}
            value={category}
            onChange={setCategory}
            className="classify-wrap"
            itemClass="sort-item"
          />
          <WorkItems home={home} works={works.slice(0, 8)} imageTransform="?imageView2/2/w/600/q/75" useCutCover imageStyle={{display: "block", ...(workHeight ? {height: `${workHeight}px`} : {})}} />
          <More
            text="更多"
            onClick={() => openWorks(category, false, home.id)}
          />
          {home.services.length > 0 && (
            <>
              <View className="space" />
              {heading(home.serviceTitle, "Service")}
              <ServiceItems
                home={home}
                services={home.services.slice(0, 8)}
                listClass="list-wrap"
                itemClass="combo-item item"
                imageTransform="?imageView2/2/w/600/q/75"
                imageStyle={workHeight ? {height: `${workHeight}px`} : undefined}
              />
              <More text="更多" onClick={() => openWorks("", true, home.id)} />
            </>
          )}
          {home.videoUrl && (
            <>
              <View className="space" />
              {heading("视频", "Videos")}
              <View style={{marginTop: "48rpx", marginBottom: "154rpx"}}><HomeVideo home={home} dark flush /></View>
            </>
          )}
          <Profile home={home} />
          <Contact home={home} dark />
        </ScrollView>
      </View>
      <Template8Menu home={home} visible={menu} headerHeight={headerHeight} onClose={() => setMenu(false)} />
    </>
  );
}
