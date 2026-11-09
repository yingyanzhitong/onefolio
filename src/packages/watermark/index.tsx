import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Image, View} from "@tarojs/components";
import Taro, {useDidShow} from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {session} from "../../services/api";
import {profileFailure} from "../../services/profile";
import {getWatermark, previewWatermark, saveWatermark, type WatermarkInfo} from "../../services/watermark";
import type {WatermarkSettings} from "../../types/watermark";
import "./index.scss";

export default function WatermarkPage() {
  const [info, setInfo] = useState<WatermarkInfo | null>(null), [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const draft = useRef<WatermarkSettings | null>(null), previewVersion = useRef(0), saving = useRef(false), mounted = useRef(true);
  const ownerToken = useRef<string>();
  const returnTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    let active = true;
    const token = session()?.token;
    ownerToken.current = token;
    setError("");
    void getWatermark().then(value => {
      if (!active) return;
      if (session()?.token !== token) {setError("登录状态已变化，请重新进入"); return;}
      draft.current = value.config; setInfo(value);
    }).catch(failure => {if (active) setError(failure.message);});
    return () => {active = false;};
  }, [attempt]);
  useDidShow(() => {
    if (ownerToken.current === session()?.token) return;
    previewVersion.current++; draft.current = null; setInfo(null); setAttempt(value => value + 1);
  });
  useEffect(() => () => {mounted.current = false; previewVersion.current++; clearTimeout(returnTimer.current); if (saving.current) void Taro.hideLoading();}, []);
  async function preview(config: WatermarkSettings) {
    const version = ++previewVersion.current, token = session()?.token;
    try {
      const result = await previewWatermark(config);
      if (mounted.current && version === previewVersion.current && token === session()?.token) setInfo(value => value && {...value, previewUrl: result.url});
    } catch (failure) {if (mounted.current && version === previewVersion.current && token === session()?.token) profileFailure(failure);}
  }
  function change(patch: Partial<WatermarkSettings>, refresh = true) {
    if (!draft.current) return;
    const config = {...draft.current, ...patch}; draft.current = config;
    setInfo(value => value && {...value, config});
    if (refresh) void preview(config);
  }
  async function memberPrompt() {
    const {confirm} = await Taro.showModal({title: "提示", content: "作品水印为VIP用户专属功能请开通会员后使用", showCancel: true, cancelText: "取消", confirmText: "立即开通"});
    if (confirm) await Taro.navigateTo({url: "/packages/membership/index"}).catch(profileFailure);
  }
  function toggle() {
    if (!draft.current || !info) return;
    const enabled = !draft.current.enabled, blocked = enabled && !info.eligible;
    change({enabled}, !blocked);
    if (blocked) void memberPrompt().catch(profileFailure);
  }
  async function save() {
    if (saving.current || !info || !draft.current) return;
    if (ownerToken.current !== session()?.token) return void Taro.showToast({title: "登录状态已变化，请重新进入", icon: "none"});
    if (!info.eligible) {await memberPrompt(); return;}
    if (!draft.current.content) return void Taro.showToast({title: "请输入水印内容", icon: "none"});
    saving.current = true;
    const token = session()?.token;
    void Taro.showLoading({title: ""});
    try {
      await saveWatermark(draft.current);
      if (mounted.current) void Taro.hideLoading();
      if (!mounted.current || token !== session()?.token) return;
      void Taro.showToast({title: "水印设置成功", icon: "success", duration: 1000});
      returnTimer.current = setTimeout(() => {if (token === session()?.token) void Taro.navigateBack().catch(profileFailure);}, 1000);
    } catch (failure) {if (mounted.current) {void Taro.hideLoading(); if (token === session()?.token) profileFailure(failure);}}
    finally {saving.current = false;}
  }
  if (!info) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  return <View className="watermark-settings wartermark">
    <OriginalFieldRow title={`水印开关(${info.config.enabled ? "开" : "关"})`} hideInput hideArrow bordered>
      <View className="evan-switch" style={{backgroundColor: info.config.enabled ? "#3C72E2" : "#f5f5f5"}} onClick={toggle}><View className="evan-switch__circle" style={{transform: info.config.enabled ? "translateX(20px)" : "translateX(0)"}} /></View>
    </OriginalFieldRow>
    <View className="image-view"><Image className="render-image" mode="widthFix" src={imageUrl(info.backgroundUrl, 1000)} /><Image className="render-image image preview-image" style={{zIndex: 99}} mode="widthFix" src={imageUrl(info.previewUrl, 1000)} /><Image className="render-image image" mode="widthFix" src={imageUrl(info.backgroundUrl, 1000)} /></View>
    <OriginalFieldRow title="水印内容" value={info.config.content} maxLength={10} placeholder="请输入水印内容" align="right" bordered hideArrow onInput={content => change({content})} />
    <OriginalFieldRow title="水印分布" hideInput hideArrow bordered><View className="distribution-options">
      {["右下", "居中", "平铺"].map((label, value) => <View className="radio" key={label}><View className="sort-item" onClick={() => change({distribution: value as 0 | 1 | 2})}><Image src={info.config.distribution === value ? "/static/worklist/checked-icon.png" : "/static/worklist/check-icon.png"} />{label}</View></View>)}
    </View></OriginalFieldRow>
    <View className="save-button"><View className="btn" onClick={() => void save().catch(profileFailure)}>保存</View></View>
  </View>;
}
