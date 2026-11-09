import {imageUrl} from "../../domain/image-url";
import { useEffect, useState } from "react";
import { Image, ScrollView, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import type { HomeMenu, HomePage } from "../../types/home";

export default function Template8Menu({home, visible, headerHeight, onClose}: {
  home: HomePage;
  visible: boolean;
  headerHeight: number;
  onClose: () => void;
}) {
  const [rendered, setRendered] = useState(visible);
  const firstWork = home.menus?.find(item => item.kind === "works");
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries((home.menus || []).filter(item => item.kind === "works").map(item => [item.id || item.kind, item.fixed ?? item === firstWork])));
  useEffect(() => {
    if (visible) {setRendered(true); return;}
    const timer = setTimeout(() => setRendered(false), 300);
    return () => clearTimeout(timer);
  }, [visible]);
  if (!rendered) return null;
  function navigate(item: HomeMenu, category?: string) {
    if (item.kind === "home") return;
    const key = item.id || item.kind;
    if (item.kind === "works" && category === undefined && home.categories.length) {
      setExpanded(current => ({...current, [key]: !current[key]})); return;
    }
    const query = `home=${encodeURIComponent(home.id)}`;
    const url = item.kind === "about" ? `/pages/about/index?${query}` :
      `/pages/${item.kind === "services" ? "services" : "works"}/index?${query}&kind=${item.kind}${item.id ? `&menu=${encodeURIComponent(item.id)}` : ""}${item.collectionId ? `&cid=${encodeURIComponent(item.collectionId)}` : ""}${category ? `&category=${encodeURIComponent(category)}` : ""}`;
    void Taro.navigateTo({url});
  }
  return <View className={`template8-side-menu m-popup slide-left__${visible ? "enter" : "leave"}`} style={{paddingTop: `calc(${headerHeight}px + 70rpx)`}}>
    <View className="popup-mask" catchMove onClick={onClose} />
    <ScrollView scrollY enhanced showScrollbar={false} className="m-popup__wrapper left">
      <View className="avatar-wrap"><Image className="avatar" mode="aspectFill" src={imageUrl(home.logo, 200)} /><View className="name">{home.name}</View></View>
      {(home.menus || []).map((item, index) => {
        const key = item.id || `${item.kind}-${index}`;
        const hasCategories = item.kind === "works" && home.categories.length > 0;
        const open = expanded[item.id || item.kind];
        return <View className="item" key={key}>
          <View className="inner-item" onClick={() => navigate(item)}>
            <View className={item.kind === "home" ? "selected" : "dot"} /><View className="_name">{item.name}</View>
            {hasCategories && <Image className="na-icon" src={`/static/navigator/${open ? "open" : "fold"}-icon.png`} />}
          </View>
          {hasCategories && open && <View className="classify-list">{home.categories.map(category => <View className="classify-item" key={category.id} onClick={() => navigate(item, category.id)}>{category.name}</View>)}</View>}
        </View>;
      })}
    </ScrollView>
  </View>;
}
