import {useEffect, useState} from "react";
import {Image, Label, Swiper, SwiperItem, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {MediaImage} from "../../components/home";
import PageState from "../../components/PageState";
import {getGuideAssets, type GuideAssets} from "../../services/guide";
import {steps} from "./content";
import "./index.scss";

export default function UserGuide() {
  const [step, setStep] = useState(0), [slide, setSlide] = useState(0);
  const [assets, setAssets] = useState<GuideAssets | null>(null), [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setError("");
    void getGuideAssets().then(value => {if (current) setAssets(value);})
      .catch((failure: Error) => {if (current) setError(failure.message);});
    return () => {current = false;};
  }, [attempt]);
  if (!assets) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  const {finishedIcon, finishedImages} = assets;
  const current = steps[step];
  const back = () => void Taro.navigateBack();
  return <View className="user-guide"><View className="step-section" data-step={step + 1}>
    <View className="step-no">{current ? <View className="no">{step + 1}</View> : <Image className="no-image" src={finishedIcon} />}{current?.title || "准备就绪，分享主页并获客"}</View>
    <View className="step-desc">{current?.description || "无论何时何地，当客户咨询或与客户沟通风格时，都可以将主页分享出去，以高效便捷的方式获客，并获取访客信息。"}</View>
    {current ? <>
      <View className="go-to">→ 前往：<Label className="to-link" onClick={() => void Taro.navigateTo({url: current.route})}>{current.link}</Label></View>
      <View className={`image-content ${step === 2 ? "center" : ""}`}>{assets.steps[step].map(url => <Image className="image-render" mode="widthFix" src={url} key={url} />)}</View>
      <View className="show-txt">操作演示 · 示例图片由 AI 生成</View>
    </> : <>
      <View className="go-to">→ 预览/分享主页：<Label className="to-link workbench-link" onClick={back}>工作台 &gt;</Label></View>
      <View className="go-to no-mg">→ 访客信息：<Label className="to-link visitors-link" onClick={() => void Taro.navigateTo({url: "/pages/visitors/index"})}>访客数据 &gt;</Label></View>
      <View className="image-content center"><Swiper className="m-swiper" autoplay interval={1500} onChange={event => setSlide(event.detail.current)}>{finishedImages.map(url => <SwiperItem className="swiper-item" key={url}><MediaImage src={url} style={{width: "306rpx", height: "632rpx"}} mode="aspectFill" /></SwiperItem>)}</Swiper></View>
      <View className="show-txt finished-caption">主页效果演示 · 示例图片由 AI 生成</View>
      <View className="indicator-dots">{finishedImages.map((url, index) => <View className={`indicator-dot ${slide === index ? "active-dot" : ""}`} key={url} />)}</View>
    </>}
    <View className="btns">{step > 0 && <View className="btn before-btn" onClick={() => setStep(value => value - 1)}>上一步</View>}<View className="btn next-btn" onClick={() => current ? setStep(value => value + 1) : back()}>{current ? "下一步" : "我知道了"}</View></View>
  </View></View>;
}
