import {imageUrl} from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { BrandHeader, MediaImage } from "../../components/home";
import PageState from "../../components/PageState";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import { coverFile } from "../../services/covers";
import { uploadProfileImage } from "../../services/api";
import { profileFailure, useAccount } from "../../services/profile";
import { beginIntroduction, changeIntroduction, readIntroduction, saveIntroduction, type IntroductionDraft } from "../../services/introduction";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function IntroductionSettings() {
  const {account, error, retry} = useAccount();
  const [form, setForm] = useState<IntroductionDraft | null>(null);
  const [busy, setBusy] = useState(false), initialized = useRef("");
  useEffect(() => {
    if (account && initialized.current !== account.home.id) {initialized.current = account.home.id; setForm(beginIntroduction(account.home));}
  }, [account?.home.id]);
  useDidShow(() => {if (account && initialized.current) setForm(readIntroduction(account.home));});
  if (!account || !form) return <PageState error={error} retry={retry} />;
  const home = account.home, value = form;
  function change(patch: Partial<IntroductionDraft>) {setForm(changeIntroduction(home, patch));}
  async function chooseCover() {
    if (busy) return;
    setBusy(true);
    try {
      const selected = await Taro.chooseImage({count: 1, sizeType: ["original"], sourceType: ["album"]});
      let path = selected.tempFilePaths[0];
      if (!path) return;
      const platform = Taro.getDeviceInfo().platform;
      if (!["mac", "windows"].includes(platform)) {
        // 保留原版的3:2请求及失败回退。当前Taro类型未收录该比例。
        try {path = (await Taro.cropImage({src: path, cropScale: "3:2" as Taro.cropImage.Option["cropScale"]})).tempFilePath;}
        catch { /* 原版裁剪失败时上传所选原图。 */ }
      }
      void Taro.showLoading({title: "上传中..."});
      const image = await uploadProfileImage(await coverFile(path));
      change({cover: {key: image.id, url: image.url, reference: {mediaId: image.id}}});
    } catch (failure) {
      const message = (failure as {errMsg?: string}).errMsg;
      if (message === "chooseImage:fail cancel") void Taro.showToast({title: "未选择图片", icon: "none"});
      else profileFailure(failure);
    } finally {void Taro.hideLoading(); setBusy(false);}
  }
  async function save() {
    if (busy) return;
    if (!value.title.trim()) return void Taro.showToast({title: "请输入标题", icon: "none"});
    setBusy(true);
    try {const saved = await saveIntroduction(value); beginIntroduction(saved.home); void Taro.showToast({title: "保存成功", icon: "success"}); setTimeout(() => void Taro.navigateBack(), 600);}
    catch (failure) {profileFailure(failure); setBusy(false);}
  }
  return <View className="home-template introduction-settings p-brand-intro">
    <BrandHeader home={home} title="品牌介绍" hideBack={false} />
    <View className="preview-tip">此页面为访客视角，仅用于预览</View>
    <View className={`preview-card ${value.cover ? "has-cover" : ""}`}>
      {value.cover ? <MediaImage className="preview-cover" src={value.cover.url} imageTransform={value.cover.url.includes("?") ? "" : "?imageView2/1/w/600/h/400/q/85"} /> : <Image className="preview-cover" mode="aspectFill" src="/static/reference/brand-cover.png" />}
      <View className="preview-mask" /><View className="preview-content"><View className="preview-title">{value.title || "品牌介绍"}</View><View className="preview-subtitle">—  {value.subtitle || "Brand Introduction"}  —</View><View className="preview-button">即刻查看</View></View>
    </View>
    <View className="form-section"><View className="cover-row"><View>封面图片</View><View className="cover-upload" onClick={() => void chooseCover()}>{value.cover ? <Image src={imageUrl(value.cover.url, 600)} mode="aspectFill" /> : <View>＋</View>}</View></View>
      <OriginalFieldRow title="标题" value={value.title} maxLength={10} align="right" hideArrow bordered disabled={busy} onInput={title => change({title})} />
      <OriginalFieldRow title="副标题" value={value.subtitle} maxLength={30} align="right" hideArrow disabled={busy} onInput={subtitle => change({subtitle})} />
    </View>
    <View className="split-space" /><OriginalFieldRow title="详情内容" hideInput onClick={() => !busy && void Taro.navigateTo({url: "/pages/introduction-content/index"})} />
    <View className="description">·品牌介绍将显示在「我的主页-关于页」菜单中</View>
    <View className="button-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View>
  </View>;
}
