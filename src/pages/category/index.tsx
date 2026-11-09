import {imageUrl} from "../../domain/image-url";
import {APP_NAME} from "../../config/brand";
import { useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro, { usePullDownRefresh, useReachBottom, useRouter, useShareAppMessage, useShareTimeline } from "@tarojs/taro";
import type { HomePage, Work } from "../../types/home";
import PageState from "../../components/PageState";
import { Contact, DEFAULT_WORK_COVER } from "../../components/home";
import { notice, openDetail } from "../../components/home/actions";
import { getHome, useHome } from "../../services/home";
import WorkWaterfall from "../works/WorkWaterfall";
import { autoImageHeight } from "../works/waterfall";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function CategoryPage() {
  const {params} = useRouter();
  const {home, error, retry} = useHome(params.home);
  const [refreshed, setRefreshed] = useState<HomePage | null>(null);
  const [refreshError, setRefreshError] = useState("");
  const [revision, setRevision] = useState(0);
  const [child, setChild] = useState("");
  const [limit, setLimit] = useState(11);
  const [exhausted, setExhausted] = useState(false);
  const data = refreshed || home;
  const category = data?.categories.find(item => item.id === params.category);
  const selected = child || category?.id;
  const parentCover = category?.cover || data?.works.find(work => (work.categoryIds?.length ? work.categoryIds : [work.categoryId]).includes(category?.id || ""))?.cover;
  const all = data?.works.filter(work => (work.categoryIds?.length ? work.categoryIds : [work.categoryId]).includes(selected || "")) || [];
  const member = data?.previewWorkLimit === 8;
  const works = all.slice(0, member ? limit : 3);
  const config = data?.workDisplay;
  const layout = config?.layoutType || 0;
  const titlePosition = config?.opusShowPosition || 0;
  const vertical = config?.classifyStyle === 1;
  const gap = titlePosition === 0 ? 20 : 10;
  const waterfallWidth = (750 - 20 - gap) / 2;
  useReachBottom(() => {
    if (!member) return;
    if (limit < all.length) setLimit(count => count + 11);
    else setExhausted(true);
  });
  usePullDownRefresh(async () => {
    try {
      const next = await getHome(params.home);
      setRefreshed(next); setLimit(11); setExhausted(false); setRevision(value => value + 1); setRefreshError("");
    } catch (error) {setRefreshError((error as Error).message);}
    finally {void Taro.stopPullDownRefresh();}
  });
  useShareAppMessage(() => ({title: data?.name || APP_NAME, path: `/pages/works/index?home=${encodeURIComponent(data?.id || "demo")}&category=${encodeURIComponent(category?.id || "")}&isShare=1`}));
  useShareTimeline(() => ({title: category?.name || data?.name || APP_NAME, imageUrl: category?.cover || all[0]?.cover, query: `home=${encodeURIComponent(data?.id || "demo")}&category=${encodeURIComponent(category?.id || "")}`}));
  if (!data) return <PageState error={error} retry={retry} />;
  if (!category) return <PageState error="分类不存在或已关闭" retry={retry} />;
  function cover(work: Work) {
    const url = work.cover || DEFAULT_WORK_COVER;
    const suffix = layout === 0 ? "imageMogr2/thumbnail/1000x10000>/format/webp" : layout === 2 ? "imageMogr2/thumbnail/1000x1000>/format/webp" : "imageMogr2/thumbnail/600x10000>/format/webp";
    return imageUrl(url, suffix);
  }
  const tags = (work: Work) => (work.categoryNames || data.categories.filter(c => (work.categoryIds?.length ? work.categoryIds : [work.categoryId]).includes(c.id)).map(c => c.name)).map(name => `#${name}`).join(" ");
  const mask = (work: Work) => titlePosition === 1 ? <View className="title-mask"><View className="top-name">{work.name}</View>{![1, 2].includes(layout) && tags(work) && <View className="top-classify">{tags(work)}</View>}</View> : null;
  const labels = (work: Work, waterfall = false) => titlePosition === 0 ? <>
    <View className={waterfall ? "waterfall-work-name" : "work-name"}>{work.name}{!waterfall && <Image src="/static/show/gray-like.png" onClick={event => {event.stopPropagation(); notice("暂不可用");}} />}</View>
    {tags(work) && <View className={waterfall ? "waterfall-work-classify" : "classify"}>{tags(work)}</View>}
  </> : null;
  return <View className="category-page">
    <View className="bg-box"><View className="text-content"><View className="class-name">{category.name}</View><View className="class-name2">CLASSFICATION</View><View className="class-num"><View className="line" />{all.length}个作品<View className="line" /></View></View><Image className="topbg" mode="aspectFill" src={imageUrl(parentCover || "", 1200)} /></View>
    {refreshError && <View className="workspace-error">{refreshError}</View>}
    {Boolean(category.children?.length) && <View className="childlist">
      <View className={`child-item ${!child ? "active" : ""}`} onClick={() => {setChild(""); setLimit(11); setExhausted(false); setRevision(value => value + 1);}}>全部</View>
      {category.children?.map(item => <View className={`child-item ${child === item.id ? "active" : ""}`} key={item.id} onClick={() => {setChild(item.id); setLimit(11); setExhausted(false); setRevision(value => value + 1);}}>{item.name}</View>)}
    </View>}
    {works.length ? <View className={`list ${layout === 1 ? "double-list__horitical" : layout === 2 ? "double-list__vertical" : layout === 3 ? "waterfall-list" : layout === 4 ? "auto-single" : ""}`}>
      {layout === 3 ? <WorkWaterfall key={`${selected}-${revision}`} works={works} width={waterfallWidth} vertical={vertical} gap={gap} cover={cover} mask={mask} labels={work => labels(work, true)} onOpen={work => openDetail(work.id, "work", data.id)} /> : works.map(work => <View className="list-item" key={work.id} style={titlePosition === 0 ? undefined : {marginBottom: layout === 4 && vertical ? "20rpx" : "10rpx"}} onClick={() => openDetail(work.id, "work", data.id)}>
        {!(work.onlyHaveVideo ?? Boolean(work.videoUrl && !work.images.length)) && <View className="img-count">{work.picTotal ?? work.images.length}图</View>}
        <View className="img-wrap"><Image className="work-image" src={cover(work)} mode="aspectFill" style={layout === 4 ? {height: `${autoImageHeight(work, 730, vertical)}rpx`} : undefined} />{mask(work)}</View>{labels(work)}
      </View>)}
    </View> : <View className={`work-empty ${vertical ? "empty-vertical" : ""}`}><Image src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关作品</View></View>}
    {(exhausted || !member) && works.length >= 3 && <Contact home={data} showSpace showContact={false} singleTheme />}
  </View>;
}
