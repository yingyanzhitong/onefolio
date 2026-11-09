import { ScrollView, View, Image } from "@tarojs/components";
import type { TemplateProps } from "../types/home";
import {
  BrandHeader,
  Contact,
  DEFAULT_WORK_COVER,
  HomeVideo,
  MediaImage,
  More,
  ServiceItems,
  SiteNav,
  WorkItems,
} from "../components/home";
import { openWorks } from "../components/home/actions";
export default function Template9({ home }: TemplateProps) {
  const categories = home.categories.filter((category) => category.cover);
  return (
    <>
      <BrandHeader home={home} />
      <View className="content">
        {categories.length > 0 && <ScrollView
          scrollX
          className="classify-list m-scroll horizontal-categories"
        >
          {categories.map((category) => (
            <View
              className="classify-item"
              key={category.id}
              onClick={() => openWorks(category.id, false, home.id)}
            >
              <View className="classify-mask">
                <MediaImage className="classify-cover" src={category.cover} />
              </View>
              <View className="name">{category.name}</View>
            </View>
          ))}
        </ScrollView>}
        <View
          className="title work-title"
          onClick={() => openWorks("", false, home.id)}
        >
          {home.workTitle}
          <Image className="enter" src="/static/common/enter-icon.png" />
        </View>
        <WorkItems home={home} works={home.works.slice(0, 6)} nameClass="work-name" imageTransform="?imageView2/0/w/1000/q/75" />
        {home.works.length > 0 && <More editorial text="探索更多" onClick={() => openWorks("", false, home.id)} />}
        <View className="split-space" />
        {home.services.length > 0 && (
          <>
            <View
              className="title combo-title"
              onClick={() => openWorks("", true, home.id)}
            >
              {home.serviceTitle}
              <Image className="enter" src="/static/common/enter-icon.png" />
            </View>
            <ServiceItems
              home={home}
              services={home.services.slice(0, 4)}
              listClass="combo-list"
              itemClass="combo-item"
              nameClass="combo-name"
              imageTransform="?imageView2/1/w/800/q/75"
              coverFallback={DEFAULT_WORK_COVER}
            />
            <More
              editorial
              className="has-bottom"
              text="探索更多"
              onClick={() => openWorks("", true, home.id)}
            />
          </>
        )}
        {home.videoUrl && (
          <>
            <View className="split-space" />
            <View className="title combo-title">视频</View>
            <View style={{marginTop: "30rpx", marginBottom: "80rpx"}}><HomeVideo home={home} /></View>
          </>
        )}
        <Contact home={home} />
      </View>
      <SiteNav home={home} bordered />
      <View className="nav-spacer" />
    </>
  );
}
