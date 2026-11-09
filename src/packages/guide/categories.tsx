import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {profileFailure} from "../../services/profile";
import {getWorkDisplay, updateWorkDisplay, type DisplaySettings} from "../../services/work-display";
import type {WorkDisplay} from "../../types/home";
import {getGuideAssets, type GuideAssets} from "../../services/guide";
import "./categories.scss";

export default function CategoryGuideSettings() {
  const [settings, setSettings] = useState<DisplaySettings | null>(null), [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [assets, setAssets] = useState<GuideAssets | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    let current = true;
    setError("");
    void Promise.all([getWorkDisplay(), getGuideAssets()]).then(([value, images]) => {if (current) {setSettings(value); setAssets(images);}})
      .catch((failure: Error) => {if (current) setError(failure.message);});
    return () => {current = false;};
  }, [attempt]);
  if (!settings || !assets) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  const {config} = settings;
  async function save(patch: Partial<WorkDisplay>) {
    if (busy.current) return;
    busy.current = true;
    try {
      const saved = await updateWorkDisplay(patch);
      setSettings(previous => previous && {...previous, config: saved.config, version: saved.version});
      void Taro.showToast({title: patch.hideAll === undefined ? "切换成功" : patch.hideAll ? "已隐藏" : "已显示", icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
  }
  return <View className="category-guide-settings">
    <OriginalFieldRow title="作品分类" hideInput bordered onClick={() => void Taro.navigateTo({url: "/packages/works/categories"})} />
    <View className="line-item has-border"><View className="line-item__left"><View className="title">分类显示“全部”</View><View className="label">展示页{config.hideAll ? "隐藏" : "显示"}分类首位全部</View></View>
      <View className={`evan-switch ${config.hideAll ? "" : "is-on"}`} onClick={() => void save({hideAll: !config.hideAll})}><View className="evan-switch__circle" /></View>
    </View>
    <View className="manage-title">分类样式</View>
    {assets.classifications.map(option => <View className={`choose-item ${config.classifyStyle === option.value ? "active" : ""}`} data-value={option.value} key={option.value} onClick={() => void save({classifyStyle: option.value})}><View className="choose-mask" /><Image src={imageUrl(option.image, 400)} /><View className="choose-txt">{option.name}</View></View>)}
  </View>;
}
