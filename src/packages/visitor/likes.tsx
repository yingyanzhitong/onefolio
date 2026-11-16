import {imageUrl} from "../../domain/image-url";
import { useRef, useState } from "react";
import { Button, Image, ScrollView, View } from "@tarojs/components";
import Taro, { useRouter, useShareAppMessage, useShareTimeline } from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import { BrandHeader, MediaImage } from "../../components/home";
import PageState from "../../components/PageState";
import WorkWaterfall from "../../pages/works/WorkWaterfall";
import { openDetail } from "../../components/home/actions";
import { workDisplay } from "../../domain/work-display";
import { useHome } from "../../services/home";
import { session } from "../../services/api";
import { changeLike, getLikes, prepareLikesShare, type LikedItem, type LikeKind } from "../../services/likes";
import type { Work } from "../../types/home";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./likes.scss";

export default function VisitorLikes() {
  const {params} = useRouter();
  const homeId = params.home || session()?.homeId || "demo";
  const {home, error, retry} = useHome(homeId);
  const [kind, setKind] = useState<LikeKind>(params.tab === "1" ? "service" : "work");
  const [items, setItems] = useState<LikedItem[]>([]), [failure, setFailure] = useState("");
  const [shareKey, setShareKey] = useState(params.share || "");
  const page = useRef(1), more = useRef(true), busy = useRef(false), generation = useRef(0), changing = useRef(new Set<string>());
  const identity = useRef("");
  async function load(reset = false, selected = kind) {
    if (!reset && (busy.current || !more.current)) return;
    const current = reset ? ++generation.current : generation.current;
    const next = reset ? 1 : page.current + 1;
    const token = session()?.token;
    setFailure(""); busy.current = true;
    if (reset) {
      const key = JSON.stringify([token, homeId, params.share, selected]);
      if (identity.current !== key) {identity.current = key; setItems([]);}
      more.current = true;
    }
    try {
      if (!params.share && !token) {more.current = false; return;}
      const result = await getLikes(homeId, selected, next, params.share);
      if (current !== generation.current || (!params.share && token !== session()?.token)) return;
      page.current = next; more.current = next * 10 < result.total;
      setItems(previous => reset ? result.items : [...previous, ...result.items]);
    } catch (error) {if (current === generation.current) setFailure((error as Error).message);}
    finally {if (current === generation.current) busy.current = false;}
  }
  useRefreshOnShow(["likes"], async () => {
    await load(true);
    setShareKey(params.share || "");
    const token = session()?.token;
    if (!params.share && token) await prepareLikesShare(homeId).then(value => {
      if (token === session()?.token) setShareKey(value.shareKey);
    }).catch(() => {if (token === session()?.token) setShareKey("");});
  }, true, JSON.stringify([homeId, params.share]));
  const sharePath = `/packages/visitor/likes?home=${encodeURIComponent(params.home || "demo")}&share=${encodeURIComponent(shareKey)}&isShare=1`;
  useShareAppMessage(() => shareKey ? {title: "我的喜欢", path: sharePath} : {title: home?.name, path: `/packages/visitor/index?home=${encodeURIComponent(params.home || "demo")}&isShare=1`});
  useShareTimeline(() => ({title: "", imageUrl: "", query: shareKey ? sharePath.split("?")[1] : `home=${encodeURIComponent(params.home || "demo")}&isShare=1`}));
  async function toggle(item: LikedItem) {
    if (changing.current.has(item.id)) return;
    changing.current.add(item.id);
    const token = session()?.token;
    try {
      const result = await changeLike(homeId, kind, item.id, !item.liked);
      if (token && token !== session()?.token) return;
      setItems(previous => previous.map(value => value.id === item.id ? {...value, liked: result.liked} : value));
    } catch (error) {void Taro.showToast({title: (error as Error).message, icon: "none"});}
    finally {changing.current.delete(item.id);}
  }
  if (!home) return <PageState error={error} retry={retry} />;
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  const light = ![1, 6, 8, 10].includes(home.templateId), layout = workDisplay(home).layoutType;
  const position = {marginTop: `calc(${headerHeight}px + 90rpx)`, height: `calc(100vh - ${headerHeight}px - 90rpx)`};
  const tags = (item: Work) => (item.categoryNames || home.categories.filter(category => (item.categoryIds || [item.categoryId]).includes(category.id)).map(category => category.name)).map(name => `#${name}`).join(" ");
  function cover(item: Work) {
    const url = [0, 1].includes(layout) ? item.cutCover || item.cover : item.cover;
    if (!/\/\/(?:image(?:qr)?\.toshow\.cc|vhome-test-1304556156\.cos\.)/.test(url)) return url;
    const suffix = layout === 0 ? "?imageMogr2/thumbnail/1000x10000>/format/webp" : [1, 2, 3].includes(layout) ? "?imageMogr2/thumbnail/600x10000>/format/webp" : "";
    return url + suffix;
  }
  return <View className="visitor-likes home-template"><View className="p-like">
    <BrandHeader home={home} title="我的喜欢" dark={!light} spacer={false} hideBack={params.isShare === "1"} />
    {params.isShare === "1" && <Image className="likes-home" style={{top: `${capsule.top + capsule.height / 2}px`}} src={light ? "/static/home-icon.png" : "/static/common/home-icon__white.png"} onClick={() => void Taro.redirectTo({url: `/pages/portfolio/index?home=${encodeURIComponent(home.id)}&isShare=1`})} />}
    <View className="m-tabs" style={{top: `${headerHeight}px`}}>{(["work", "service"] as LikeKind[]).map(value => <View key={value} className={`m-tab ${kind === value ? "active" : ""}`} onClick={() => {setKind(value); void load(true, value);}}>{value === "work" ? "作品" : "套餐"}</View>)}</View>
    <ScrollView scrollY className={kind === "service" ? "content-like content-like__1" : `like-works-list ${layout === 1 ? "double-list__horitical" : layout === 2 ? "double-list__vertical" : layout === 3 ? "waterfall-list" : ""}`} style={position} onScrollToLower={() => void load()}>
      {failure ? <View className="likes-error" onClick={() => void load(true)}>{failure}</View> : items.length ? kind === "service" ? items.map(item => <View className="combo-item" key={item.id} onClick={() => openDetail(item.id, "service", home.id)}>
        <View><MediaImage src={item.cover} imageTransform="?imageView2/1/w/800/q/75" style={{height: "332rpx", width: "340rpx", borderRadius: "16rpx 16rpx 0 0"}} /></View>
        <View className="combo-name">{item.name}</View><View className="combo-price">{Boolean((item as {amount?: number}).amount) && <View className="currency">￥</View>}{(item as {amount?: number}).amount || "价格面议"}</View>
      </View>) : layout === 3 ? <WorkWaterfall works={items as (Work & {liked: boolean})[]} width={355} vertical={false} gap={20} cover={cover} mask={() => null} labels={item => <><View className="waterfall-work-name">{item.name}</View>{tags(item) && <View className="waterfall-work-classify">{tags(item)}</View>}</>} onOpen={item => openDetail(item.id, "work", home.id)} /> : <View className="list-container">{items.map(item => <View className="list-item" key={item.id}>
        <View className="img-wrap"><Image className="work-image" mode="aspectFill" src={imageUrl(cover(item as Work), 600)} onClick={() => openDetail(item.id, "work", home.id)} /></View>
        <View className="work-name">{item.name}<View className="like-wrap" onClick={() => void toggle(item)}><Image src={item.liked ? "/static/show/liked-icon.png" : "/static/show/gray-like.png"} /></View></View>
        {tags(item as Work) && <View className="classify">{tags(item as Work)}</View>}
      </View>)}</View> : !busy.current && <View className="work-empty"><Image src="/static/show/empty-icon.png" /><View className="empty-txt">暂无喜欢{kind === "work" ? "作品" : "套餐"}</View></View>}
    </ScrollView>
    <Button className="like-icon" openType="share"><Image src="/static/show/icon-share.png" /></Button>
  </View></View>;
}
