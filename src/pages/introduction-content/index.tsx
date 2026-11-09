import { useEffect, useRef, useState } from "react";
import { ScrollView, Textarea, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader } from "../../components/home";
import PageState from "../../components/PageState";
import CoverGrid from "../home-cover/CoverGrid";
import IntroductionVideo from "./IntroductionVideo";
import { profileFailure, useAccount } from "../../services/profile";
import { uploadProfileImage } from "../../services/api";
import { coverFile, type CoverImage } from "../../services/covers";
import { beginIntroduction, changeIntroduction, readIntroduction, saveIntroduction } from "../../services/introduction";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function IntroductionContent() {
  const {account, error, retry} = useAccount();
  const [tab, setTab] = useState(0), [synopsis, setSynopsis] = useState("");
  const [align, setAlign] = useState<"left" | "center" | "right">("left"), [images, setImages] = useState<CoverImage[]>([]);
  const [savedVideo, setSavedVideo] = useState("");
  const [dragging, setDragging] = useState(false), [saving, setSaving] = useState(false), [progress, setProgress] = useState<number | null>(null);
  const initialized = useRef(""), busy = useRef(false);
  useEffect(() => {
    if (!account || initialized.current === account.home.id) return;
    initialized.current = account.home.id; const value = readIntroduction(account.home);
    setSynopsis(value.synopsis); setAlign(value.textAlign); setImages(value.images);
    setSavedVideo(account.home.brandIntroduction?.videoUrl || "");
  }, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home;
  async function chooseImages() {
    if (busy.current) return;
    busy.current = true;
    try {
      const selected = await Taro.chooseImage({count: Math.min(9, 15 - images.length), sizeType: ["original"], sourceType: ["album"]});
      for (let index = 0; index < selected.tempFilePaths.length; index++) {
        setProgress(Math.ceil(index / selected.tempFilePaths.length * 100));
        const uploaded = await uploadProfileImage(await coverFile(selected.tempFilePaths[index]), undefined,
          current => setProgress(Math.ceil((index + current / 100) / selected.tempFilePaths.length * 100)));
        setImages(previous => [...previous, {key: uploaded.id, url: uploaded.url, reference: {mediaId: uploaded.id}}]);
        setProgress(Math.ceil((index + 1) / selected.tempFilePaths.length * 100));
      }
    } catch (failure) {profileFailure(failure);}
    finally {setProgress(null); busy.current = false;}
  }
  async function save() {
    if (busy.current) return;
    busy.current = true; setSaving(true);
    try {
      const value = changeIntroduction(home, {synopsis, textAlign: align, images});
      const saved = await saveIntroduction({...value, title: value.title || "品牌介绍"}, true); beginIntroduction(saved.home);
      void Taro.showToast({title: "保存成功", icon: "success"}); setTimeout(() => void Taro.navigateBack(), 2000);
    } catch (failure) {profileFailure(failure); busy.current = false; setSaving(false);}
  }
  return <View className="home-template introduction-content">
    <BrandHeader home={home} title="详情内容" hideBack={false} onBack={() => {if (dragging) setDragging(false); else if (!busy.current) void Taro.navigateBack();}} />
    <View className="intro-tabs">{["图文介绍", "视频介绍"].map((label, index) => <View className={`intro-tab ${tab === index ? "selected" : ""}`} key={label} onClick={() => !busy.current && setTab(index)}><View className="tab-label">{label}</View>{tab === index && <View className="tab-line" />}</View>)}</View>
    {tab === 0 ? <><ScrollView className="p-txt" scrollY={!dragging}>
      <View className="m-textarea"><Textarea className="textarea" value={synopsis} maxlength={300} placeholder="点击填写文字介绍～" placeholderStyle="color: #bdbdbd" style={{textAlign: align}} onInput={event => setSynopsis(event.detail.value)} />
        <View className="textarea-footer"><View className="footer-left align-options">{(["left", "center", "right"] as const).map(value => <View className={`align-button ${align === value ? "active" : ""}`} key={value} onClick={() => setAlign(value)}><View className={`align-icon align-icon--${value}`}><View className="align-line" /><View className="align-line" /><View className="align-line" /></View></View>)}</View><View className="limit">{synopsis.length}/300</View></View>
      </View>
      <View className="img-do"><CoverGrid id="intro-images" images={images} maximum={15} disabled={saving || progress !== null} onAdd={() => void chooseImages()} onRemove={index => setImages(previous => previous.filter((_, i) => i !== index))} onChange={setImages} onDragging={value => {setDragging(value); if (value) void Taro.vibrateShort().catch(() => {});}} /></View>
      <View className="img__label-info">* 将展示在[我的主页-关于页-品牌介绍]中；</View>
    </ScrollView><View className="btn-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View></> : <IntroductionVideo account={account} savedVideo={savedVideo} onSavedVideoChange={setSavedVideo} />}
    {progress !== null && <View className="intro-upload-overlay"><View className="popup-mask" catchMove /><View className="popup-wrapper"><View className="upload-pop"><View className="upload-pop__title">正在上传</View><View className="upload-pop__process">已完成{progress}%</View><View className="process-wrapper"><View className="inner-process" style={{width: `${progress}%`}} /></View></View></View></View>}
  </View>;
}
