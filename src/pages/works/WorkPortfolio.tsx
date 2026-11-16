import PageState from "../../components/PageState";
import {useWorkPages} from "../../services/home";
import {imageUrl} from "../../domain/image-url";
import {orderedWorks} from "../../domain/work-order";
import { useEffect, useRef, useState } from "react";
import Taro, { useAddToFavorites, useDidShow, useRouter, useShareAppMessage, useShareTimeline } from "@tarojs/taro";
import { Button, Image, ScrollView, Text, View } from "@tarojs/components";
import type { HomePage, Work } from "../../types/home";
import { BrandHeader, Contact, MediaImage, SiteNav, DEFAULT_WORK_COVER } from "../../components/home";
import {openBooking,  callPhone, notice, openDetail, openSearch } from "../../components/home/actions";
import WorkWaterfall from "./WorkWaterfall";
import { autoImageHeight } from "./waterfall";
import { workDisplay } from "../../domain/work-display";
import { useResourceLikes } from "../../services/likes";
import {workListMember, workListShare} from "../../domain/work-list";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./original.scss";
import "./services-original.scss";

export default function WorkPortfolio({home, initialCategory, templateId, standalone = false}: {home: HomePage; initialCategory: string; templateId: number; standalone?: boolean}) {
  const {params} = useRouter();
  const likes = useResourceLikes(home.id);
  const config = workDisplay(home);
  const vertical = config.classifyStyle === 1;
  const dark = [1, 6, 8, 10].includes(templateId);
  const tab = !standalone && templateId !== 8;
  const member = workListMember(home);
  const combined = !tab && templateId !== 8 && (home.servicePackagesEnabled ?? home.services.length > 0);
  const [activeTab, setActiveTab] = useState(0), [serviceCategory, setServiceCategory] = useState(""), [serviceLimit, setServiceLimit] = useState(10);
  const theme = [4, 5, 7, 9].includes(templateId) ? 3 : [6, 8, 10].includes(templateId) ? 1 : templateId;
  const window = Taro.getWindowInfo(), menu = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(menu.top - status, 4) + menu.height + 4;
  const menuCenter = menu.top + menu.height / 2;
  const safeHeight = Math.max(window.screenHeight - (window.safeArea?.bottom ?? window.screenHeight), 0);
  const [category, setCategory] = useState(initialCategory || (config.hideAll ? home.categories[0]?.id || "" : ""));
  const [child, setChild] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [limit, setLimit] = useState(15);
  const [exhausted, setExhausted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const lastScroll = useRef(0);
  const children = home.categories.find(item => item.id === category)?.children || [];
  const selected = child || category;
  const pages=useWorkPages(home,selected);
  const filtered = pages.remote?pages.items:orderedWorks(home.works.filter(work => !selected || (work.categoryIds?.length ? work.categoryIds : [work.categoryId]).includes(selected)), selected);
  const works = filtered.slice(0, member ? limit : 3);
  const services = home.services.filter(item => !serviceCategory || (item.categoryIds || [item.categoryId]).includes(serviceCategory));
  const serviceCategories = home.serviceCategories || [];
  const titlePosition = config.opusShowPosition;
  const layout = config.layoutType;
  const [autoWidth, setAutoWidth] = useState(730);
  const tags = (work: Work) => (work.categoryNames || home.categories.filter(c => (work.categoryIds || [work.categoryId]).includes(c.id)).map(c => c.name)).map(name => `#${name}`).join(" ");
  const updateBarColor = () => {void Taro.setNavigationBarColor({frontColor: dark ? "#ffffff" : "#000000", backgroundColor: dark ? "#111111" : "#ffffff"});};
  // The legacy standalone page mounts its list after onShow; match its next-show update.
  useDidShow(() => {if (standalone) updateBarColor();});
  useEffect(() => {if (!standalone) updateBarColor();}, [dark, standalone]);
  useEffect(() => {
    if (layout !== 4) return;
    let cancelled = false;
    Taro.nextTick(() => {
      if (cancelled) return;
      Taro.createSelectorQuery().select(".works-page .work-image").boundingClientRect(rectangle => {
        if (!cancelled && !Array.isArray(rectangle) && rectangle?.width) setAutoWidth(Math.round(rectangle.width * 750 / window.windowWidth));
      }).exec();
    });
    return () => {cancelled = true;};
  }, [layout, vertical, works.length, window.windowWidth]);
  const share = () => workListShare(home, category, params, standalone);
  useShareAppMessage(share);
  useShareTimeline(() => ({title: home.name, query: share().query}));
  useAddToFavorites(() => ({title: home.name, query: share().query}));
  function select(id: string, sub = false) {
    if (sub) setChild(id);
    else {setCategory(id); setChild("");}
    setExpanded(false); setLimit(15); setExhausted(false);
    void Taro.pageScrollTo({scrollTop: 0, duration: 300});
  }
  function onScroll(top: number) {
    if (standalone) return;
    if (top <= 0) setCollapsed(false);
    else if (top - lastScroll.current > 10) setCollapsed(true);
    else if (lastScroll.current - top > 10) setCollapsed(false);
    lastScroll.current = top;
  }
  function more() {
    if (!member) return;
    if(pages.remote && limit>=filtered.length && pages.hasMore){void pages.more();setLimit(count=>count+30);return;}
    if(pages.error){notice(pages.error);pages.retry();return;}
    if (limit < filtered.length) setLimit(count => count + 15);
    else if(!pages.loading)setExhausted(true);
  }
  const navHeight = tab ? (dark ? "72px" : `${safeHeight + 50}px`) : "0px";
  const listPadding = vertical ? (combined ? 80 : 0) + (children.length ? 94 : 0) : 24 + (home.categories.length ? 82 : 0) + (combined ? 100 : -16) + (children.length ? 84 : 0);
  const searchDark = !tab || [1, 6, 10].includes(templateId);
  async function contactActions() {
    try {
      const {tapIndex} = await Taro.showActionSheet({itemList: ["微信联系（点击复制）", ...(home.phone ? ["电话联系"] : [])]});
      if (tapIndex === 0) {
        if (!home.wechat) return notice("未提供");
        await Taro.setClipboardData({data: home.wechat}); notice("复制成功");
      } else if (tapIndex === 1) callPhone(home);
    } catch {}
  }
  function cover(work: Work) {
    const url = ([0, 1].includes(layout) ? work.cutCover || work.cover : work.cover) || DEFAULT_WORK_COVER;
    const suffix = layout === 0 ? "imageMogr2/thumbnail/1000x10000>/format/webp" : layout === 2 ? "imageMogr2/thumbnail/1000x1000>/format/webp" : layout === 4 ? "imageView2/2/w/1000/q/75" : "imageMogr2/thumbnail/600x10000>/format/webp";
    return imageUrl(url, suffix);
  }
  function labels(work: Work, waterfall = false) {
    if (titlePosition !== 0) return null;
    return <>
      <View className={waterfall ? "waterfall-work-name" : "work-name"}>{work.name}{!waterfall && <View className="like-wrap"><Image src={likes.works.includes(work.id) ? "/static/show/liked-icon.png" : "/static/show/gray-like.png"} onClick={() => void likes.toggle(work.id)} /></View>}</View>
      {tags(work) && <View className={waterfall ? "waterfall-work-classify" : "classify"}>{tags(work)}</View>}
    </>;
  }
  function titleMask(work: Work) {
    return titlePosition === 1 ? <View className="title-mask"><View className="top-name">{work.name}</View>{![1, 2].includes(layout) && tags(work) && <View className="top-classify">{tags(work)}</View>}</View> : null;
  }
  const waterfallWidth = ((window.windowWidth - (vertical ? 96 : 0)) * 750 / window.windowWidth - 20 - (titlePosition === 0 ? 20 : 10)) / 2;
  if(pages.loading)return <PageState error="" retry={pages.retry} />;
  if(pages.error && !pages.items.length)return <PageState error={pages.error} retry={pages.retry} />;
  return <View className={`home-template works-page work-list__tmp work-list__tmp-${theme} ${standalone ? "standalone-work-list" : ""}`}>
    <BrandHeader home={home} title="" dark={standalone || dark} hideBack spacer={false} />
    <View className={`header-search-btn ${searchDark ? "is-dark-theme" : "is-white-theme"}`} style={{top: `${menuCenter}px`}} onClick={() => openSearch(home.id, activeTab === 1)}>
      <Image className="header-search-icon" src={`/static/show/search-icon${searchDark ? "__white" : ""}.png`} />
    </View>
    {combined && <View className="m-tabs" style={{top: `${headerHeight}px`}}><View className={`m-tab ${activeTab === 0 ? "active" : ""}`} onClick={() => setActiveTab(0)}>{home.menus?.find(item => item.kind === "works")?.name || "作品"}</View><View className={`m-tab ${activeTab === 1 ? "active" : ""}`} onClick={() => setActiveTab(1)}>{home.menus?.find(item => item.kind === "services")?.name || "套餐"}</View></View>}
    {activeTab === 0 ? <>
    {expanded && <View className="classify-expanded-mask" onClick={() => setExpanded(false)} />}
    {home.categories.length > 0 && <View className={`sort-module ${vertical ? "sort-vertical" : ""} ${expanded ? "is-expanded" : ""} ${dark ? "is-dark-theme" : ""}`} style={{top: `calc(${headerHeight}px + ${vertical ? (combined ? 80 : 0) : (combined ? 98 : 0)}rpx)`, ...(vertical ? {bottom: `${tab ? 2 * safeHeight + 100 : templateId === 8 ? 0 : 148}rpx`} : {})}}>
      {vertical ? <ScrollView className="sort-content sort-content2" scrollY enhanced showScrollbar={false} scrollIntoView={category ? `tab_${category}` : undefined}>
        {!config.hideAll && <View className={`sort-item ${!category ? "active" : ""}`} onClick={() => select("")}>全部</View>}
        {home.categories.map(c => <View className={`sort-item ${category === c.id ? "active" : ""}`} id={`tab_${c.id}`} key={c.id} onClick={() => select(c.id)}>{c.name}</View>)}
      </ScrollView> : <>
        <View className="classify-bar"><ScrollView className="sort-content space" scrollX enableFlex scrollWithAnimation style={combined ? undefined : {paddingTop: 0}}>
          {!config.hideAll && <View className={`sort-item ${!category ? "active" : ""}`} onClick={() => select("")}>全部</View>}
          {home.categories.map(c => <View className={`sort-item ${category === c.id ? "active" : ""}`} key={c.id} onClick={() => select(c.id)}>{c.name}</View>)}
        </ScrollView><View className="classify-expand-trigger" onClick={() => setExpanded(value => !value)}><View className={`classify-arrow ${expanded ? "expanded" : ""}`} /></View></View>
        {expanded && <View className="classify-expanded-panel">
          {!config.hideAll && <View className={`expanded-classify-item ${!category ? "active" : ""}`} onClick={() => select("")}>全部</View>}
          {home.categories.map(c => <View className={`expanded-classify-item ${category === c.id ? "active" : ""}`} key={c.id} onClick={() => select(c.id)}>{c.name}</View>)}
        </View>}
      </>}
      {!vertical && children.length > 0 && <ScrollView className="childlist" scrollX enableFlex style={{marginTop: combined ? "20rpx" : "10rpx"}}>
        <View className={`child-item ${!child ? "active" : ""}`} onClick={() => select("", true)}>综合</View>
        {children.map(c => <View className={`child-item ${child === c.id ? "active" : ""}`} key={c.id} onClick={() => select(c.id, true)}>{c.name}</View>)}
      </ScrollView>}
    </View>}
    {vertical && children.length > 0 && <ScrollView className="childlist childfixed" scrollX enableFlex style={{top: `calc(${headerHeight}px + ${combined ? 80 : 0}rpx)`}}>
      <View className={`child-item ${!child ? "active" : ""}`} onClick={() => select("", true)}>综合</View>
      {children.map(c => <View className={`child-item ${child === c.id ? "active" : ""}`} key={c.id} onClick={() => select(c.id, true)}>{c.name}</View>)}
    </ScrollView>}
    <ScrollView className={`list ${vertical ? "vertical-layout" : ""} ${layout === 1 ? "double-list__horitical" : layout === 2 ? "double-list__vertical" : layout === 3 ? "waterfall-list" : layout === 4 ? "auto-single" : ""}`} style={{paddingTop: `calc(${headerHeight}px + ${listPadding}rpx)`}} scrollY lowerThreshold={300} onScroll={event => onScroll(event.detail.scrollTop)} onScrollToLower={more}>
      {works.length ? layout === 3 ? <WorkWaterfall key={`${selected}-${vertical}-${titlePosition}`} works={works} width={waterfallWidth} vertical={vertical} gap={titlePosition === 0 ? 20 : 10} cover={cover} mask={titleMask} labels={work => labels(work, true)} onOpen={work => openDetail(work.id, "work", home.id)} /> : <View className="list-container">{works.map(work => <View className="list-item" key={work.id} style={titlePosition === 0 ? undefined : {marginBottom: layout === 4 ? (vertical ? "20rpx" : "24rpx") : "10rpx"}}>
        {!(work.onlyHaveVideo ?? Boolean(work.videoUrl && !work.images.length)) && <View className="img-count">{work.picTotal ?? work.images.length}图</View>}
        <View className="img-wrap" onClick={() => openDetail(work.id, "work", home.id)}>
          <Image className="work-image" src={cover(work)} mode="aspectFill" style={layout === 4 ? {height: `${autoImageHeight(work, autoWidth, vertical)}rpx`} : undefined} />{titleMask(work)}
        </View>{labels(work)}
      </View>)}</View> : <View className={`work-empty ${vertical ? "empty-vertical" : ""}`}><Image src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关作品</View></View>}
      {(!member || exhausted) && works.length >= 3 && <Contact home={home} showSpace showContact={false} singleTheme />}
      {tab && <View className="m-tabbar__placeholder" style={{height: navHeight}} />}
      {!tab && <View className="fix-bottom__placeholder" />}
    </ScrollView>
    {!tab && templateId !== 8 && <View className="fix-bottom"><View className="fix-left" onClick={() => void Taro.redirectTo({url: `/pages/about/index?home=${encodeURIComponent(home.id)}${params.isShare === "1" ? "&isShare=1" : ""}`})}><Image src={imageUrl(home.logo, 200)} mode="aspectFill" />{home.menus?.find(item => item.kind === "about")?.name || "关于"}</View><Button className="action-item share-btn" openType="share"><Image src="/static/show/show-share.png" />分享</Button><View className="action-item" onClick={() => void contactActions()}><Image src="/static/show/show-msg.png" />联系</View></View>}
    </> : <View className="service-portfolio dark-page">
      {serviceCategories.length > 0 && <View className="classify-wrap black-theme" style={{top: `calc(${headerHeight}px + 110rpx)`}}><ScrollView className="classify" scrollX enableFlex scrollWithAnimation>{[{id: "", name: "全部"}, ...serviceCategories].map(item => <View className={`classify-item ${serviceCategory === item.id ? "active" : ""}`} key={item.id} onClick={() => {setServiceCategory(item.id); setServiceLimit(10);}}>{item.name}</View>)}</ScrollView></View>}
      <ScrollView className="combo-content dark-theme" scrollY style={{paddingTop: `calc(${headerHeight}px + ${110 + (serviceCategories.length ? 102 : 0)}rpx)`}} onScroll={event => onScroll(event.detail.scrollTop)} onScrollToLower={() => setServiceLimit(value => Math.min(value + 10, services.length))}><View style={{minHeight: "101%", overflow: "hidden"}}>
        {services.length ? services.slice(0, serviceLimit).map(item => <View className="combo-item" key={item.id} onClick={() => openDetail(item.id, "service", home.id)}><MediaImage src={item.cover} imageTransform="?imageView2/1/w/800/q/75" style={{height: "346rpx", width: "100%", borderRadius: "10rpx"}} /><View className="shadow" /><View className="combo-name">{item.name}</View><View className="combo-price"><Text className="unit">￥</Text>{item.amount || "价格面议"}</View></View>) : <View className="work-empty"><Image className="media-image" src="/static/show/empty-icon.png" /><View className="empty-txt">暂无相关套餐</View></View>}
      </View></ScrollView>
    </View>}
    {home.bookingEnabled && <View className={`like-icon appoint-icon ${collapsed ? "collapse" : ""}`} onClick={() => openBooking(home.id)}><Image src="/static/show/appoint-icon.png"/><View className="like-txt">预约</View></View>}
    <View className={`like-icon ${collapsed ? "collapse" : ""}`} onClick={() => void Taro.navigateTo({url: `/packages/visitor/index?home=${encodeURIComponent(home.id)}${params.isShare === "1" ? "&isShare=1" : ""}`})}><Image src="/static/brand/user-icon.png" /><View className="like-txt">我的</View></View>
    {tab && <SiteNav home={home} active="works" dark={[1, 6, 10].includes(templateId)} bordered={![1, 6, 10].includes(templateId)} />}
  </View>;
}
