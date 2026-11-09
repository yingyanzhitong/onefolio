import {imageUrl} from "../domain/image-url";
import {orderedWorks} from "../domain/work-order";
import { useState } from "react";
import { Image, View } from "@tarojs/components";
import { useReachBottom } from "@tarojs/taro";
import type { TemplateProps } from "../types/home";
import {
  BrandHeader,
  Contact,
  Cover,
  MediaImage,
  More,
  SiteNav,
  WorkItems,
} from "../components/home";
import { callPhone, openLocation, openWorks } from "../components/home/actions";
import { WechatContactPopup } from "../components/home/ContactPopup";
export default function Template5({ home }: TemplateProps) {
  const [qr, setQr] = useState(false);
  const [limit, setLimit] = useState(3);
  const menus = [
    {
      name: home.workTitle,
      icon: "/static/reference/template5-menu-0.png",
      action: () => openWorks("", false, home.id),
    },
    {
      name: "微信",
      icon: "/static/reference/template5-menu-1.png",
      action: () => setQr(true),
    },
    {
      name: "电话",
      icon: "/static/reference/template5-menu-2.png",
      action: () => callPhone(home),
    },
    {
      name: "定位",
      icon: "/static/reference/template5-menu-3.png",
      action: () => openLocation(home),
    },
  ];
  const categories = home.categories.length
    ? home.categories
    : [{ id: "", name: "作品", cover: "" }];
  useReachBottom(() => setLimit(value => Math.min(value + 3, categories.length)));
  return (
    <>
      <BrandHeader home={home} />
      <View className="cover-wrap">
        <Cover home={home} />
      </View>
      <View className="menu-items">
        {menus.map((menu) => (
          <View className="menu-item" key={menu.name} onClick={menu.action}>
            <Image className="media-image" src={imageUrl(menu.icon, 128)} />
            <View>{menu.name}</View>
          </View>
        ))}
      </View>
      {categories.slice(0, limit).map((category) => {
        const works = orderedWorks(home.works.filter((work) => !category.id || (work.categoryIds || [work.categoryId]).includes(category.id)), category.id).slice(0, 8);
        const cover = category.cover || works[0]?.cover || "";
        return (
        <View className="category-work-block" key={category.id}>
          {category.name && cover && <View className="classify-title">
            <View className="name">{category.name}</View>
            <Image className="image" mode="widthFix" src="/static/reference/classification-heading.png" />
          </View>}
          {cover && <MediaImage
            className="category-cover"
            src={cover}
            imageTransform="?imageView2/2/w/1400/q/85"
            onClick={() => openWorks(category.id, false, home.id)}
          />}
          <WorkItems
            home={home}
            works={works}
            imageTransform="?imageView2/2/w/700/q/75"
            horizontal
            listClass="classify-work-list"
            nameClass="work-name"
          />
          {works.length > 0 && <More
            editorial
            text={`探索更多${category.name ? ` - ${category.name}` : ""}`}
            onClick={() => openWorks(category.id, false, home.id)}
          />}
        </View>
      );})}
      <View className="split" />
      <Contact home={home} />
      <SiteNav home={home} bordered />
      <View className="nav-spacer" />
      <WechatContactPopup home={home} visible={qr} onClose={() => setQr(false)} missingCodePlaceholder missingWechatText="" />
    </>
  );
}
