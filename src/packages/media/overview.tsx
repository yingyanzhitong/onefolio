import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Image, Label, ScrollView, Video, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { MediaImage } from "../../components/home";
import PageState from "../../components/PageState";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import { useAccount } from "../../services/profile";
import "./overview.scss";

const background = "/packages/media/static/overview-background.png";
const open = (url: string) => void Taro.navigateTo({url});
function ModuleInfo({title, empty, emptyTitle, emptyIntro, onEdit, children}: {title: string; empty: boolean; emptyTitle: string; emptyIntro: string; onEdit: () => void; children?: ReactNode}) {
  return <View className="m-module__info"><View className="m-module__title">{title}{!empty && <View className="edit-icon" onClick={onEdit}>编辑</View>}</View>{empty ? <View className="empty-txt" onClick={onEdit}><View className="empty-title">{emptyTitle}</View><View className="empty-intro">{emptyIntro}</View></View> : children}</View>;
}
export default function HomeOverview() {
  const {account, error, retry} = useAccount();
  const [collapsed, setCollapsed] = useState(false), [playing, setPlaying] = useState(false);
  const window = Taro.getWindowInfo(), menu = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0, height = status + 2 * Math.max(menu.top - status, 4) + menu.height + 4;
  useEffect(() => {
    if (!account) return;
    const timer = setTimeout(() => {void Taro.createSelectorQuery().select(".pic-txt").boundingClientRect(rect => {if (rect && !Array.isArray(rect)) setCollapsed(rect.height > 160);}).exec();}, 0);
    return () => clearTimeout(timer);
  }, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home, intro = home.brandIntroduction;
  const social = [home.douyinQr ? "抖音" : "", home.redbookQr ? "小红书" : "", home.finderUserName ? "视频号" : ""].filter(Boolean).join("，");
  const emptyContact = !(home.wechat || home.phone || home.redbookQr);
  const infoEmpty = !(intro?.synopsis || intro?.images?.length);
  const works = home.works.slice(0, 9), groups = Array.from({length: Math.ceil(works.length / 3)}, (_, index) => works.slice(index * 3, index * 3 + 3));
  const badge = ["/static/reference/vip-unopened.png", "/static/reference/vip-basic.png", "/static/reference/vip-advanced.png", "/static/reference/vip-professional.png", "/static/common/team-vip.png", "/static/reference/vip-unopened.png", "/static/reference/vip-basic.png"][home.memberStatus ?? ({basic: 1, advanced: 2, professional: 3, team: 4}[account.plan] || 0)];
  const brand = () => open("/pages/brand-info/index");
  return <View className="home-overview"><View className="p-overview">
    <View className="overview-header" style={{height: `${height}px`, paddingTop: `${status}px`, backgroundImage: `url(${background})`, "--nav-menu-center": `${menu.top + menu.height / 2}px`} as CSSProperties}><Image className="back-icon" src="/static/common/back-white.png" onClick={() => void Taro.navigateBack()} /><Label className="title">个人中心</Label></View>
    <View className="heaader-bg" style={{backgroundImage: `url(${background})`}} />
    <View className="user-info"><View className="user-info__avatar"><View className="m-avatar"><MediaImage className="avatar" src={home.logo} imageTransform="?imageView2/1/w/200/q/75" /><Image className="vip-icon" src={badge} /></View><View className="edit-btn" onClick={brand}>编辑</View></View>
      <View className="username">{home.name}</View>{[["地区", home.district?.split(",").join("")], ["地址", home.address], ["简介", home.synopsis]].map(([label, value]) => <View className="info-item" key={label}><Label className="label">{label}：</Label><Label className="value">{value || "暂无"}</Label></View>)}
    </View>
    {(!account.workspace || account.workspace.permission === "owner") && <View className="personal-account-entry"><OriginalFieldRow title="账号管理" icon="/static/reference/workbench-user.png" hideInput onClick={() => open("/packages/account/manage")} /></View>}
    {emptyContact ? <View className="connect-item empty" onClick={brand}><Image src="/static/index/add-icon.png" /><View className="connect-title"><View className="title">联系方式</View><View className="label">增加联系方式</View></View></View> : <ScrollView className="connect" scrollX>
      {home.phone && <View className="connect-item" onClick={brand}><Image className="mobile-icon" src="/static/index/mobile-icon.png" /><View className="connect-title"><View className="title">联系电话</View><View className="value">{home.phone.slice(0, 11)}</View></View></View>}
      {home.wechat && <View className="connect-item" onClick={brand}><Image className="wx-icon" src="/static/index/wx-icon.png" /><View className="connect-title"><View className="title">微信</View><View className="value">{home.wechat}</View></View></View>}
      {social && <View className="connect-item" onClick={brand}><Image className="social-icon" src="/packages/media/static/social.png" /><View className="connect-title"><View className="title">社交媒体</View><View className="value">{social}</View></View></View>}
    </ScrollView>}
    <ModuleInfo title="主页封面" empty={!home.covers.length} emptyTitle="+上传封面图" emptyIntro="客户对你的第一印象" onEdit={() => open("/pages/home-cover/index")}><ScrollView className="covers" scrollX>{home.covers.map((url, index) => <MediaImage className="cover-item" key={`${url}-${index}`} src={url} imageTransform="?imageView2/1/w/200/q/60" />)}</ScrollView></ModuleInfo>
    <ModuleInfo title="主页视频" empty={!home.videoUrl} emptyTitle="+上传主页视频" emptyIntro="让客户更好的了解你" onEdit={() => open("/packages/media/home-video")}><View className="video-wrap" onClick={() => {const video = Taro.createVideoContext("overviewVideo"); if (playing) video.pause(); else video.play(); setPlaying(!playing);}}><Video id="overviewVideo" src={home.videoUrl} controls={false} showCenterPlayBtn={false} objectFit="contain" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />{!playing && <Image className="video-play" src="/static/index/play-icon.png" />}</View></ModuleInfo>
    <ModuleInfo title="作品分类" empty={!home.categories.length} emptyTitle="+创建作品分类" emptyIntro="分类展示作品，浏览体验更佳" onEdit={() => open("/packages/works/categories")}><ScrollView className="worklist" scrollX>{home.categories.map(category => <View className="work-item" key={category.id} onClick={() => open(`/packages/works/category-edit?id=${encodeURIComponent(category.id)}`)}>{category.cover ? <View className="work-cover"><MediaImage src={category.cover} imageTransform="?imageView2/1/w/250/q/85" /></View> : <Image src="/static/reference/default-work-cover.jpg" mode="aspectFill" />}<View className="work-name">{category.name}</View></View>)}</ScrollView></ModuleInfo>
    <ModuleInfo title="作品展示" empty={!works.length} emptyTitle="+上传作品展示" emptyIntro="上传作品、案例、展示业务水平" onEdit={() => open("/packages/works/manage")}><ScrollView className="work-set" scrollX>{groups.map((group, index) => <View className="col-set" key={index}>{group.map(work => <View className="set-item" key={work.id} onClick={() => open(`/packages/works/detail?home=${encodeURIComponent(home.id)}&id=${encodeURIComponent(work.id)}&ownerPreview=1`)}><MediaImage src={work.cover} imageTransform="?imageView2/1/w/250/q/85" /><View className="set-content"><View className="name">{work.name}</View><View className="time">{work.date || ""}</View></View></View>)}</View>)}</ScrollView></ModuleInfo>
    <ModuleInfo title={intro?.title || "图文介绍"} empty={infoEmpty} emptyTitle="+上传图文介绍" emptyIntro="可上传品牌介绍、获奖经历等" onEdit={() => open("/pages/introduction-content/index")}><View className={`pic-txt ${collapsed ? "overflow" : ""}`}><View className="txt">{intro?.synopsis}</View><View className="pic-list">{intro?.images?.map((url, index) => <MediaImage src={url} key={`${url}-${index}`} imageTransform="?imageView2/1/w/250/q/85" />)}</View>{collapsed && <View className="overflow-section"><View className="overflow-mask" /><View className="open" onClick={() => setCollapsed(false)}><Label>展开</Label><Image src="/static/index/open-icon.png" /></View></View>}</View></ModuleInfo>
    <View className="bottom-button"><View className="btn-item active" onClick={() => open(`/pages/portfolio/index?home=${encodeURIComponent(home.id)}&ownerPreview=1`)}><Image className="size-1" src="/static/index/eye-icon.png" />预览主页</View><View className="btn-item" onClick={() => open("/pages/templates/index")}><Image className="size-2" src="/static/index/change-icon.png" />更换模板</View><View className="btn-item" onClick={() => open("/pages/home-manage/index")}><Image className="size-3" src="/static/index/edit-icon.png" />编辑主页</View></View>
  </View></View>;
}
