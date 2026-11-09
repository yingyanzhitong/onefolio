import {imageUrl} from "../../domain/image-url";
import { useEffect, useState } from "react";
import { Image, ScrollView, View } from "@tarojs/components";
import Taro, { useRouter } from "@tarojs/taro";
import { BrandHeader } from "../../components/home";
import PageState from "../../components/PageState";
import type { WorkDisplay } from "../../types/home";
import { profileFailure, useAccount } from "../../services/profile";
import { getWorkDisplay, updateWorkDisplay, type DisplaySettings } from "../../services/work-display";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function WorkDisplaySettings() {
  const {params} = useRouter();
  const {account, error: accountError, retry: retryAccount} = useAccount();
  const [settings, setSettings] = useState<DisplaySettings | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [help, setHelp] = useState(false);
  const [railHeight, setRailHeight] = useState<number>();
  useEffect(() => {
    let current = true;
    setError("");
    void getWorkDisplay().then(value => {if (current) setSettings(value);})
      .catch((failure: Error) => {if (current) setError(failure.message);});
    return () => {current = false;};
  }, [attempt]);
  useEffect(() => {
    if (!settings) return;
    Taro.nextTick(() => {
      Taro.createSelectorQuery().select(".work-display-settings .list .item").boundingClientRect(rectangle => {
        // 原版View自然撑开，ScrollView采用预览卡片的实际高度。
        if (rectangle && !Array.isArray(rectangle)) setRailHeight(rectangle.height);
      }).exec();
    });
  }, [settings?.options]);
  if (!account || !settings) return <PageState error={accountError || error} retry={() => {retryAccount(); setAttempt(value => value + 1);}} />;
  const {config, options} = settings;
  const window = Taro.getWindowInfo();
  const bottom = Math.max(window.screenHeight - (window.safeArea?.bottom ?? window.screenHeight), 0);
  async function save(patch: Partial<WorkDisplay>) {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await updateWorkDisplay(patch);
      setSettings(previous => previous && {...previous, config: saved.config, version: saved.version});
      const title = patch.hideAll === undefined ? "切换成功" : patch.hideAll ? "已隐藏" : "已显示";
      void Taro.showToast({title, icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {setSaving(false);}
  }
  return <View className="home-template work-display-settings">
    <BrandHeader home={account.home} title="作品展示" hideBack={false} spacer={false} />
    <View style={{width: "100%", height: `${2 * (window.statusBarHeight || 0) + 70}rpx`}} />
    {params.from !== "work" && <View className="items-wrap">
      <View className="item" onClick={() => void Taro.navigateTo({url: "/packages/works/categories"})}><Image className="img" src="/static/index/classify-entry.png" /><View className="txt">作品分类</View></View>
      <View className="item" onClick={() => void Taro.navigateTo({url: "/packages/works/manage"})}><Image className="img" src="/static/index/work-entry.png" /><View className="txt">作品管理</View></View>
    </View>}
    <View className="work-wrap">
      <View className="title">作品列表布局</View>
      <ScrollView className="list" scrollX style={railHeight === undefined ? undefined : {height: `${railHeight}px`}}>{options.layouts.map(item => <View className={`item ${config.layoutType === item.value ? "selected" : ""}`} data-value={item.value} key={item.value} onClick={() => void save({layoutType: item.value})}>
        <View className="image-wrap"><Image src={imageUrl(item.imageUrl, 400)} /></View><View className="info">{item.name}</View>
      </View>)}</ScrollView>
    </View>
    <View className="work-wrap" style={{paddingBottom: 0}}>
      <View className="title">作品分类布局</View>
      <View className="container classification-options">{options.classifications.map(item => <View className={`choose-item ${config.classifyStyle === item.value ? "active" : ""}`} data-value={item.value} key={item.value} onClick={() => void save({classifyStyle: item.value})}>
        <View className="image-wrap"><Image src={imageUrl(item.imageUrl, 400)} /></View><View className="choose-txt">{item.name}</View>
      </View>)}</View>
      <View className="line-item has-border">
        <View className="line-item__left"><View className="title" onClick={() => setHelp(true)}>分类首位显示“全部”<Image className="warn-icon" src="/static/common/warn-icon.png" /></View><View className="label">开启后，作品分类{config.hideAll ? "隐藏" : "显示"}首位全部汇总</View></View>
        <View className={`evan-switch ${config.hideAll ? "" : "is-on"}`} style={{backgroundColor: config.hideAll ? "#f5f5f5" : "#3C72E2"}} onClick={() => void save({hideAll: !config.hideAll})}><View className="evan-switch__circle" style={{transform: config.hideAll ? "translateX(0)" : "translateX(20px)"}} /></View>
      </View>
    </View>
    <View className="work-wrap" style={{paddingBottom: "40rpx"}}>
      <View className="title">作品名称显示</View>
      <View className="container name-options">{options.namePositions.map(item => <View className={`choose-item ${config.opusShowPosition === item.value ? "active" : ""}`} key={item.value} onClick={() => void save({opusShowPosition: item.value})}>
        <View className="image-wrap"><Image src={imageUrl(item.imageUrl, 400)} /></View><View className="choose-txt">{item.name}</View>
      </View>)}</View>
    </View>
    <View className="work-wrap" style={{paddingBottom: `${bottom}px`}}>
      <View className="title">作品详情显示</View>
      <View className="container header-options">{options.headers.map(item => <View className={`choose-item ${config.showHeaders === item.value ? "active" : ""}`} data-value={String(item.value)} key={String(item.value)} onClick={() => void save({showHeaders: !config.showHeaders})}>
        <View className="image-wrap"><Image src={imageUrl(item.imageUrl, 400)} /></View><View className="choose-txt">{item.name}</View>
      </View>)}</View>
    </View>
    {help && <View className="display-help slide-bottom__enter">
      <View className="popup-mask" catchMove onClick={() => setHelp(false)} />
      <View className="m-popup__wrapper bottom"><View className="pop-title"><Image className="close-icon" src="/static/common/black-close.png" onClick={() => setHelp(false)} />分类首页显示“全部”</View><View style={{display: "flex", justifyContent: "center"}}><Image className="pop-image" mode="widthFix" src={imageUrl(options.helpImage, 1000)} /></View><View className="pop-txt">关闭后，作品分类首位不显示全部汇总，仅显示详细分类。</View></View>
    </View>}
  </View>;
}
