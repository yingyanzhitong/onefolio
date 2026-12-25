import {imageUrl} from "../../domain/image-url";
import {WorkPhotoViewer, type PhotoViewerHandle} from "./WorkPhotoViewer";
import {useEffect, useRef, useState} from "react";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {Button, Image, Input, Label, ScrollView, Video, View} from "@tarojs/components";
import Taro, {useAddToFavorites, useDidShow, useRouter, useShareAppMessage, useShareTimeline} from "@tarojs/taro";
import type {HomePage, Work, WorkMedia} from "../../types/home";
import {BrandHeader, Contact} from "../../components/home";
import {callPhone, notice, openSchedule} from "../../components/home/actions";
import PageState from "../../components/PageState";
import {getHome, useHome} from "../../services/home";
import {changeLike, getLikeStates} from "../../services/likes";
import {api, session} from "../../services/api";
import {imageRatio, nextWorkPhotoLimit, workDetailRoute, workMedia, workPhotos} from "../../domain/work-detail";
import {serviceImage} from "../../domain/service-detail";
import {workImage} from "../../domain/work-image";
import PhotoLayouts, {DetailPhoto, usePhotoSizes} from "./PhotoLayouts";
import "../../templates/styles/original.scss";
import "../../templates/styles/compat.scss";
import "./detail.scss";
import "./access-password.scss";
import {readWorkAccess, unlockWorkAccess} from "./work-access";

export default function WorkDetailPage() {
  const {params} = useRouter();
  const route = workDetailRoute(params);
  const {home, error, retry} = useHome(route.homeId, params.ownerPreview === "1",route.workId);
  const [unlocked, setUnlocked] = useState<{key: string; work: Work} | null>(null);
  const [checkedAccess, setCheckedAccess] = useState("");
  const [, refreshIdentity] = useState(0);
  const accessPassword = useRef("");
  useDidShow(() => refreshIdentity(value => value + 1));
  const token = session()?.token || "", identity = useRef({token, version: 0});
  if (identity.current.token !== token) identity.current = {token, version: identity.current.version + 1};
  const accessKey = `${route.homeId}:${route.workId}:${identity.current.version}`;
  const work = home?.works.find(item => item.id === route.workId);
  useEffect(() => {accessPassword.current = "";}, [accessKey]);
  useEffect(() => {
    if (!home || !work?.locked || !token) return;
    let active = true;
    void readWorkAccess(home.id, work.id).then(value => {
      if (active && token === session()?.token && value.granted && value.work) setUnlocked({key: accessKey, work: value.work});
    }).catch(() => {}).finally(() => {if (active) setCheckedAccess(accessKey);});
    return () => {active = false;};
  }, [home?.id, work?.id, work?.locked, accessKey]);
  if (!home) return <PageState error={error} retry={retry} />;
  if (!work) return <View className="loading-page">内容不存在或已下架</View>;
  const allowed = unlocked?.key === accessKey ? unlocked.work : null;
  if (work.locked && !allowed && token && checkedAccess !== accessKey) return <PageState error="" retry={retry} />;
  if (work.locked && !allowed) return <WorkAccessPassword home={home} work={work} shared={route.shared} onUnlock={(work, password) => {accessPassword.current = password; setUnlocked({key: accessKey, work});}} />;
  return <WorkDetail key={accessKey} initialHome={home} initialWork={allowed || work} shared={route.shared} ownerPreview={params.ownerPreview === "1"} accessPassword={accessPassword.current} onLocked={() => setUnlocked(null)} />;
}

function WorkAccessPassword({home, work, shared, onUnlock}: {home: HomePage; work: Work; shared: boolean; onUnlock: (work: Work, password: string) => void}) {
  const [password, setPassword] = useState(""), busy = useRef(false);
  useEffect(() => {
    void Taro.setNavigationBarColor({frontColor: "#000000", backgroundColor: "#ffffff"});
    return () => {void Taro.setNavigationBarColor({frontColor: "#ffffff", backgroundColor: "#111111"});};
  }, []);
  async function unlock() {
    if (busy.current) return;
    if (!/^[A-Za-z0-9]{1,6}$/.test(password)) return notice("密码错误");
    busy.current = true;
    try {const result = await unlockWorkAccess(home.id, work.id, password); onUnlock(result.work, password);}
    catch (failure) {const value=failure as {errorCode?:string;message?:string};notice(value.errorCode === "INVALID_WORK_PASSWORD" ? "密码错误" : value.message || "验证失败，请重试");}
    finally {busy.current = false;}
  }
  function back() {void (shared ? Taro.redirectTo({url:`/pages/portfolio/index?home=${encodeURIComponent(home.id)}&isShare=1`}) : Taro.navigateBack()).catch(()=>notice("页面打开失败，请重试"));}
  return <View className="home-template work-access-password pwd-page">
    <BrandHeader home={home} title="" hideBack={shared && work.detail?.shareHomeVisible === false} backIcon={shared ? "/static/home-icon.png" : undefined} onBack={back} />
    <View className="img-wrap"><Image className="img" src="/packages/works/static/password-lock.png" /></View>
    <View className="name">{work.name}</View>
    <View className="input-wrap"><View className="m-input"><Input className="access-password-input" type="text" maxlength={100} value={password} placeholder="输入相册密码" placeholderStyle="color:#bdbdbd" onInput={event => setPassword(event.detail.value)} onConfirm={() => void unlock()} /></View></View>
    <View className="btn access-submit" onClick={() => void unlock()}>查看</View>
  </View>;
}

function WorkDetail({initialHome, initialWork, shared, ownerPreview, accessPassword, onLocked}: {initialHome: HomePage; initialWork: Work; shared: boolean; ownerPreview: boolean; accessPassword?: string; onLocked: () => void}) {
  const viewer = useRef<PhotoViewerHandle>(null);
  const [home, setHome] = useState(initialHome), [work, setWork] = useState(initialWork);
  const [layout, setLayout] = useState<0 | 1 | 2>(initialWork.detail?.layout || 0), [limit, setLimit] = useState(11);
  const [liked, setLiked] = useState(false), [refreshing, setRefreshing] = useState(false), [expanded, setExpanded] = useState(false), [overflow, setOverflow] = useState(false);
  const [metrics, setMetrics] = useState(() => Taro.getWindowInfo()), [capsule, setCapsule] = useState(() => Taro.getMenuButtonBoundingClientRect());
  const busy = useRef(false), likeVersion = useRef(0), refreshVersion = useRef(0);
  const scrollTop = useRef(0), lastLoad = useRef(0);
  const media = workMedia(work);
  const {cover, showHeader, body} = workPhotos(work, home);
  const customHeader = Boolean(work.headerImage && showHeader);
  const onlyPhoto = !customHeader && media.length === 1 && media[0].type === 0;
  const onlyVideo = !customHeader && media.length <= 1 && media.every(item => item.type !== 0);
  const {photos, recordSize} = usePhotoSizes(onlyPhoto ? media : body.slice(0, limit), layout, onlyPhoto);
  const dark = onlyPhoto || onlyVideo || [1, 6, 8, 10].includes(home.templateId);
  const color = dark ? "#111111" : "#ffffff";
  const status = metrics.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  const safeBottom = Math.max(metrics.screenHeight - (metrics.safeArea?.bottom ?? metrics.screenHeight), 18);
  const description = work.description + (work.categoryNames || home.categories.filter(category => (work.categoryIds || [work.categoryId]).includes(category.id)).map(category => category.name)).map(name => `#${name}`).join("");
  const sharePath = `/packages/works/detail?home=${encodeURIComponent(home.id)}&id=${encodeURIComponent(work.id)}&isShare=1`;
  const shareCover = work.headerImage ? work.cover : cover?.url || work.cover;
  const shareImage = serviceImage(shareCover, "?imageView2/1/w/500/h/400/q/85");
  useShareAppMessage(() => ({title: work.name, imageUrl: shareImage, path: sharePath}));
  useShareTimeline(() => ({title: work.name, imageUrl: shareImage, query: sharePath.split("?")[1]}));
  useAddToFavorites(() => ({title: home.name || work.name, imageUrl: serviceImage(shareCover, "?imageMogr2/thumbnail/1400x10000>/format/webp/quality/80"), query: `home=${encodeURIComponent(home.id)}&id=${encodeURIComponent(work.id)}`}));
  useEffect(() => {
    const resize = () => {setMetrics(Taro.getWindowInfo()); setCapsule(Taro.getMenuButtonBoundingClientRect());};
    Taro.onWindowResize(resize);
    return () => {Taro.offWindowResize(resize);};
  }, []);
  useEffect(() => {
    void Taro.setNavigationBarTitle({title: work.name});
    void Taro.setNavigationBarColor({frontColor: dark ? "#ffffff" : "#000000", backgroundColor: color});
    return () => {likeVersion.current++; refreshVersion.current++;};
  }, [work.id, dark]);
  useEffect(() => {
    if (!onlyPhoto) return;
    Taro.nextTick(() => {Taro.createSelectorQuery().select(".work-info_desc-measure").boundingClientRect(rect => {
      if (rect && !Array.isArray(rect)) setOverflow(rect.height > 72 * metrics.windowWidth / 750 + .5);
    }).exec();});
  }, [onlyPhoto, description]);
  const likeIdentity = useRef("");
  function loadLike() {
    const version = ++likeVersion.current, token = session()?.token;
    const key = JSON.stringify([token, home.id, work.id]);
    if (likeIdentity.current !== key) {likeIdentity.current = key; setLiked(false);}
    if (token) return getLikeStates(home.id).then(value => {
      if (version === likeVersion.current && token === session()?.token) setLiked(value.works.includes(work.id));
    }).catch(() => {});
  }
  useRefreshOnShow(["likes"], loadLike, true, `${home.id}:${work.id}`);
  async function toggleLike() {
    if (busy.current) return;
    busy.current = true; const version = ++likeVersion.current, token = session()?.token;
    try {
      const result = await changeLike(home.id, "work", work.id, !liked);
      if (version === likeVersion.current && (!token || token === session()?.token)) setLiked(result.liked);
    } catch (failure) {notice((failure as Error).message || "操作失败，请重试");}
    finally {busy.current = false;}
  }
  async function refresh() {
    if (refreshing || scrollTop.current > 50) return;
    const version = ++refreshVersion.current; setRefreshing(true);
    try {
      const value = await getHome(home.id, ownerPreview,initialWork.id, true);
      let item = value.works.find(item => item.id === work.id);
      if (item?.locked) {
        try {item = session() ? (await readWorkAccess(home.id, work.id)).work : accessPassword ? (await unlockWorkAccess(home.id, work.id, accessPassword)).work : undefined;}
        catch (error) {onLocked(); throw error;}
        if (!item) {onLocked(); return;}
      }
      if (!item) throw Error("内容不存在或已下架");
      if (version === refreshVersion.current) {setHome(value); setWork(item); setLimit(11); setLayout(item.detail?.layout || 0);}
    } catch (failure) {notice((failure as Error).message);}
    finally {if (version === refreshVersion.current) setRefreshing(false);}
  }
  function back() {
    const target = shared ? Taro.redirectTo({url: `/pages/portfolio/index?home=${encodeURIComponent(home.id)}&isShare=1`}) : Taro.navigateBack();
    void target.catch(() => notice("页面打开失败，请重试"));
  }
  function preview(url: string) {
    if (!work.detail?.imageSavingAllowed && ["mac", "windows", "linux"].includes(Taro.getDeviceInfo().platform)) return;
    const urls = [...new Set(media.filter(item => item.type === 0).map(item => item.url))];
    if (!urls.includes(url)) urls.unshift(url);
    viewer.current?.open(urls, urls.indexOf(url));
  }
  async function contact() {
    try {
      const {tapIndex} = await Taro.showActionSheet({itemList: ["微信联系（点击复制）", ...(home.phone ? ["电话联系"] : [])]});
      if (tapIndex === 0) {
        if (!home.wechat) return notice("未提供");
        await Taro.setClipboardData({data: home.wechat}); notice("复制成功");
      } else callPhone(home);
    } catch (failure) {if (!/cancel/i.test((failure as {errMsg?: string}).errMsg || (failure as Error).message || "")) notice("操作失败，请重试");}
  }
  function actions() {
    return <View className={`fix-bottom ${home.scheduleVisible ? "has-schedule" : ""}`} style={{paddingBottom: `${onlyPhoto || onlyVideo ? safeBottom : Math.min(safeBottom, 34)}px`, backgroundColor: color}}>
      <View className="action-item" onClick={() => void toggleLike()}><Image src={liked ? "/static/show/liked-icon.png" : dark ? "/static/show/unlike-icon.png" : "/static/show/like-icon-black.png"} />喜欢</View>
      <Button className="action-item share-btn" openType="share"><Image src={dark ? "/static/show/show-share.png" : "/static/show/show-share_black.png"} />分享</Button>
      {home.scheduleVisible && <View className="action-item" onClick={() => openSchedule(home.id)}><Image src="/static/index/schedule.png" />档期</View>}
      <View className="action-item" onClick={() => void contact()}><Image src={dark ? "/static/show/show-msg.png" : "/static/show/show-msg_black.png"} />联系</View>
    </View>;
  }
  function simpleHeader() {
    return <View className="video-header" style={{paddingTop: `${status}px`, height: `${headerHeight}px`}}>{(!shared || work.detail?.shareHomeVisible !== false) && <View className={shared ? "home-icon" : "back-icon"} onClick={back}><Image src={shared ? "/static/common/home-icon__white.png" : "/static/common/back-white.png"} /></View>}</View>;
  }
  function playVideo(item: WorkMedia, index: number) {
    if (item.type === 2) return <View className="sp-wrap" onClick={() => {
      if (!item.feedId) return notice("视频有误");
      void Taro.openChannelsActivity({finderUserName: home.finderUserName || "", feedId: item.feedId}).catch(failure => {if(!/cancel/.test(failure.errMsg || ""))notice("视频有误");});
    }}><Image className="sp-video" mode="aspectFit" src={serviceImage(item.poster || "", "?imageMogr2/thumbnail/1500x844>/format/webp")} /><Image className="play-icon" src="/static/index/play-icon.png" /></View>;
    return <Video id={`detailVideo${index}`} src={item.url} poster={imageUrl(work.detail?.videoCover || item.poster || "", 1200)} autoplay={onlyVideo} objectFit="contain" controls onPlay={() => media.filter(value => value.type === 1 && value.id !== item.id).forEach(value => Taro.createVideoContext(`detailVideo${media.indexOf(value)}`).pause())} />;
  }
  const template = [4, 5, 7, 9].includes(home.templateId) ? 3 : home.templateId;
  return <View className={`work-detail-page detail-page-shell home-template ${shared ? "is-shared" : ""}`} style={{backgroundColor: color}}>
    {onlyPhoto ? <View className="single-work">{simpleHeader()}<View className="container">
      <ScrollView enableFlex scrollY className="single-image-scroll" style={{height: `calc(100vh - ${safeBottom + 50}px)`}}>{photos[0] && <DetailPhoto photo={photos[0]} suffix="?imageMogr2/thumbnail/1400x10000/quality/80" watermark={home.watermarkSuffix} gap={3} onMeasure={recordSize} height={Math.floor(750 * photos[0].height / photos[0].width)} onClick={() => preview(media[0].url)} />}</ScrollView>
      <View className="work-descrition" style={{bottom: `${safeBottom + 60}px`}}><View className="name">{work.name}</View>{description && <View className={`work-info_desc ${overflow && !expanded ? "has-over" : ""}`}>{overflow && !expanded && <><Label className="open-btn-spacer" /><View className="open-btn is-collapsed" onClick={() => setExpanded(true)}>展开全文</View></>}{description}{overflow && expanded && <Label className="open-btn is-expanded" onClick={() => setExpanded(false)}>收起全文</Label>}</View>}{description && <View className="work-info_desc work-info_desc-measure">{description}</View>}</View>{actions()}
    </View></View> : onlyVideo ? <View className="only-video">{simpleHeader()}{media[0] && <View className="work-video">{playVideo(media[0], 0)}</View>}<View className="work-info_name">{work.name}</View>{description && <View className={`work-info_desc ${description.length > 54 && !expanded ? "has-over" : ""}`}>{description}</View>}{description.length > 54 && <View className="open-btn" onClick={() => setExpanded(value => !value)}>{expanded ? "收起" : "展开"}全文</View>}<View className="bottom-placeholder" />{actions()}</View> : <View className={`wrap detail-module__${template}`} style={{backgroundColor: color}}>
      <BrandHeader home={home} title={work.name} dark={dark} hideBack={shared && work.detail?.shareHomeVisible === false} spacer={false} backIcon={shared ? dark ? "/static/common/home-icon__white.png" : "/static/home-icon.png" : undefined} onBack={back} />
      <ScrollView className="detail" scrollY lowerThreshold={200} refresherEnabled refresherTriggered={refreshing} refresherDefaultStyle="black" refresherThreshold={45} style={{paddingTop: `${headerHeight}px`, height: `calc(100vh - ${headerHeight}px)`}} onRefresherRefresh={() => void refresh()} onScroll={event => {
        scrollTop.current = event.detail.scrollTop;
        if (event.detail.scrollHeight - event.detail.scrollTop - metrics.windowHeight > 800 || Date.now() - lastLoad.current < 150) return;
        lastLoad.current = Date.now(); setLimit(value => nextWorkPhotoLimit(value, body.length, layout));
      }}>
        {showHeader && cover && <View className="cover-image" style={{height: `${imageRatio(cover.aspectRatio) && imageRatio(cover.aspectRatio) !== 1 ? Math.round(750 / imageRatio(cover.aspectRatio)) : 562}rpx`, maxHeight: "133.33vw"}}><Image className="cover-real-image cover-image-loaded" mode="widthFix" src={workImage(cover.url, "?imageMogr2/thumbnail/1400x10000>/format/webp/quality/80", home.watermarkSuffix)} onClick={() => preview(cover.url)} /></View>}
        <View className={body.length || work.description ? "work-wrap" : ""}><View className="work-name"><View className="txt-wrap">{work.name}</View><Image src={layout === 0 ? dark ? "/static/worklist/pool-check__white.png" : "/static/worklist/pool.png" : dark ? "/static/worklist/single-check__white.png" : "/static/worklist/single-check.png"} onClick={() => {setLayout(value => value === 0 ? work.detail?.layout === 2 ? 2 : 1 : 0); setLimit(11);}} /></View>{Boolean(work.categoryNames?.length) && <View className="classify">{work.categoryNames?.map(name => <View className="classify-item" key={name}>{name}</View>)}</View>}{work.description && <View className={`work-describe ${dark ? "work-describe--dark" : ""}`}>{work.description}</View>}</View>
        {media.some(item => item.type !== 0) && <View className="video-list-wrap hastop">{media.map((item, index) => item.type === 0 ? null : <View className="video-wrap" key={item.id}>{playVideo(item, index)}</View>)}</View>}
        <PhotoLayouts photos={photos} layout={layout} onOpen={preview} onMeasure={recordSize} watermark={home.watermarkSuffix} />
        <View className="work-visite">{work.detail?.showViewCount && <View className="visite-num"><Image src="/static/show/eye-icon.png" />{work.detail.viewCount}</View>}{(work.detail?.showCreatedAt ?? Boolean(work.date)) && <View className="work-time">{work.date}</View>}</View><View className="split" /><Contact home={home} showContact={false} singleTheme /><View className="bottom-placeholder" />
      </ScrollView>{actions()}
    </View>}
    <WorkPhotoViewer ref={viewer} watermark={home.watermarkSuffix} allowSave={work.detail?.imageSavingAllowed === true}
      top={status} bottom={safeBottom} />
  </View>;
}
