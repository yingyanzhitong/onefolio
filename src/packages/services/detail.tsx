import {features} from "../../config/features";
import {originalImageUrl} from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Button, Image, Label, View } from "@tarojs/components";
import Taro, { useRouter, useShareAppMessage, useShareTimeline } from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import PageState from "../../components/PageState";
import { MediaImage } from "../../components/home";
import {openBooking,  callPhone, notice } from "../../components/home/actions";
import { serviceBodyImages, serviceImage, serviceParameterRows } from "../../domain/service-detail";
import { useHome } from "../../services/home";
import { session } from "../../services/api";
import { changeLike, getLikeStates } from "../../services/likes";
import "./detail.scss";

const icons: Record<string, string> = {
  duration: "/packages/services/static/detail/duration.png", originals: "/packages/services/static/detail/originals.png",
  retouch: "/packages/services/static/detail/retouch.png", delivery: "/packages/services/static/detail/delivery.png",
  clothes: "/packages/services/static/detail/clothes.png", makeup: "/packages/services/static/detail/makeup.png",
  brand: "/packages/services/static/detail/brand.png", style: "/packages/services/static/detail/style.png",
};

export default function ServiceDetail() {
  const {params} = useRouter();
  const {home, error, retry} = useHome(params.home, params.ownerPreview === "1");
  const service = home?.services.find(item => item.id === params.id);
  const [liked, setLiked] = useState(false), [changing, setChanging] = useState(false);
  const generation = useRef(0), busy = useRef(false);
  const likeIdentity = useRef("");
  function refreshLike() {
    const current = ++generation.current, token = session()?.token;
    const key = JSON.stringify([token, home?.id, params.id]);
    if (likeIdentity.current !== key) {likeIdentity.current = key; setLiked(false);}
    if (home && token) return getLikeStates(home.id).then(value => {
      if (current === generation.current && token === session()?.token) setLiked(value.services.includes(params.id || ""));
    }).catch(error => {if (current === generation.current) notice((error as Error).message);});
  }
  useRefreshOnShow(["likes"], refreshLike, !!home, `${home?.id}:${params.id}`);
  useEffect(() => () => {generation.current++;}, [home?.id, params.id]);
  useEffect(() => {if (service) void Taro.setNavigationBarTitle({title: service.name});}, [service?.name]);
  const sharePath = `/packages/services/detail?home=${encodeURIComponent(home?.id || params.home || "demo")}&id=${encodeURIComponent(params.id || "")}&isShare=1`;
  const shareImage = service ? serviceImage(service.cover, "?imageView2/1/w/500/h/400/q/85") : "";
  useShareAppMessage(() => ({title: service?.name, imageUrl: shareImage, path: sharePath}));
  useShareTimeline(() => ({title: service?.name, imageUrl: shareImage, query: sharePath.split("?")[1]}));
  async function toggle() {
    if (!home || !service || busy.current) return;
    busy.current = true; setChanging(true);
    const token = session()?.token;
    try {
      const result = await changeLike(home.id, "service", service.id, !liked);
      if (!token || token === session()?.token) setLiked(result.liked);
    } catch (error) {notice((error as Error).message || "操作失败，请重试");}
    finally {busy.current = false; setChanging(false);}
  }
  async function contact() {
    if (!home) return;
    if (home.bookingEnabled) {openBooking(home.id, service?.id); return;}
    try {
      const {tapIndex} = await Taro.showActionSheet({itemList: ["微信联系（点击复制）", ...(home.phone ? ["电话联系"] : [])]});
      if (tapIndex === 0) {
        if (!home.wechat) {notice("未提供"); return;}
        await Taro.setClipboardData({data: home.wechat}); notice("复制成功");
      } else callPhone(home);
    } catch (error) {if (!/cancel/.test((error as {errMsg?: string}).errMsg || "")) notice("操作失败，请重试");}
  }
  if (!home) return <PageState error={error} retry={retry} />;
  if (!service) return <View className="loading-page">内容不存在或已下架</View>;
  const images = serviceBodyImages(service), rows = serviceParameterRows(service);
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const safeBottom = Math.max(window.screenHeight - (window.safeArea?.bottom ?? window.screenHeight), 18);
  function preview(current: string) {
    const urls = [service!.cover, ...images].map(originalImageUrl);
    const selected = originalImageUrl(current);
    void Taro.previewImage({current: selected, urls, showmenu: service!.imageSavingAllowed === true}).catch(() => notice("预览失败，请重试"));
  }
  return <View className="service-detail-page"><View className="combo-detail white">
    <View className="header-wrap" style={{paddingTop: `${capsule.top}px`, height: `${capsule.height}px`, paddingBottom: "8px"}}>
      <View className="back-wrap" onClick={() => {
        const navigate = params.isShare === "1" ? Taro.redirectTo({url: `/pages/portfolio/index?home=${encodeURIComponent(home.id)}&isShare=1`}) : Taro.navigateBack();
        void navigate.catch(() => notice("页面打开失败，请重试"));
      }}><Image className={params.isShare === "1" ? "home-icon" : "back-icon"} src={params.isShare === "1" ? "/static/home-icon.png" : "/static/common/back-icon.png"} /></View>
    </View>
    <View className="section"><MediaImage src={service.cover} imageTransform="?imageMogr2/thumbnail/!800x/quality/60" style={{width: "750rpx", height: "750rpx"}} onClick={() => preview(service.cover)} />
      <View className="combo-name">{service.name}</View><View className="combo-price"><Label className="amount">{Boolean(service.amount) && <Label className="unit">￥</Label>}{service.amount || "价格面议"}</Label>
        {Boolean(service.amount) && <Label className="deposit">{service.deposit ? `定金￥${service.deposit}` : "全款"}</Label>}
      </View>
    </View>
    <View className="section mgt">{rows.length > 0 && <View className="list">{rows.map((row, index) => <View className="item" key={`${row.name}-${index}`}><Image className="img" src={icons[row.icon]} /><View className="title">{row.name}</View><View className="val">{row.value}</View></View>)}</View>}
      {service.description && <View className="txt-section border"><View className="txt-title">服务详情</View><View className="txt-content">{service.description}</View></View>}
      {service.tips && <View className="txt-section"><View className="txt-title">温馨提示</View><View className="txt-content">{service.tips}</View></View>}
    </View>
    {images.map((url, index) => <View className="img-item" key={`${url}-${index}`}><MediaImage src={url} mode="widthFix" imageTransform="?imageView2/2/w/1400/q/85" style={{width: "100%"}} onClick={() => preview(url)} /></View>)}
    <View className="fix-bottom" style={{paddingBottom: `${safeBottom}px`}}><View className="action-item border" onClick={() => {if (!changing) void toggle();}}>{liked ? "已喜欢" : "喜欢"}</View><Button className="action-item share-btn" openType="share">分享</Button><View className="action-item rounded-btn" onClick={() => void contact()}>{features.onlineBooking && home.bookingEnabled ? "在线预约" : "联系我们"}</View></View>
  </View></View>;
}
