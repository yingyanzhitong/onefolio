import {orderedWorks} from "../domain/work-order";
import { useState } from "react";
import { View } from "@tarojs/components";
import type { TemplateProps } from "../types/home";
import {
  ActionIcons,
  BrandHeader,
  CategoryTabs,
  Contact,
  Cover,
  HomeVideo,
  MediaImage,
  More,
  SectionTitle,
  ServiceItems,
  SiteNav,
  WorkItems,
} from "../components/home";
import { openWorks } from "../components/home/actions";
export default function Template2({ home }: TemplateProps) {
  const [category, setCategory] = useState(home.showAllCategories === false ? home.categories[0]?.id || "" : "");
  const works = category
    ? orderedWorks(home.works.filter((work) => (work.categoryIds || [work.categoryId]).includes(category)), category)
    : home.works;
  return (
    <>
      <BrandHeader home={home} />
      <View className="cover-wrap">
        <Cover home={home} />
      </View>
      <MediaImage className="index-avatar" src={home.logo} />
      <View className="index-name">{home.name}</View>
      <View className="index-desc">{home.synopsis}</View>
      <ActionIcons home={home} />
      <View className="split" />
      <View className="classify">
        <SectionTitle title={home.workTitle} en="Works" />
        {home.categories.length > 0 && (
          <CategoryTabs home={home} value={category} onChange={setCategory} />
        )}
        <WorkItems home={home} works={works.slice(0, home.previewWorkLimit || 8)} useCutCover />
        <More onClick={() => openWorks(category, false, home.id)} />
      </View>
      {home.services.length > 0 && (
        <>
          <View className="split" />
          <View className="classify">
            <SectionTitle title={home.serviceTitle} en="Service" />
            <ServiceItems home={home} services={home.services.slice(0, 6)} imageTransform="?imageView2/2/w/600/q/75" />
            <More onClick={() => openWorks("", true, home.id)} />
          </View>
        </>
      )}
      {home.videoUrl && (
        <>
          <View className="split" />
          <View className="classify">
            <SectionTitle title="视频" en="Videos" />
            <View style={{marginTop: "70rpx"}}><HomeVideo home={home} /></View>
          </View>
        </>
      )}
      <View className="split" />
      <Contact home={home} />
      <SiteNav home={home} bordered />
      <View className="nav-spacer" />
    </>
  );
}
