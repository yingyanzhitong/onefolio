import { useEffect, useRef, useState } from "react";
import { Label, ScrollView, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader } from "../../components/home";
import PageState from "../../components/PageState";
import { api } from "../../services/api";
import { profileFailure, useAccount } from "../../services/profile";
import { coverFile, existingCover, saveCovers, uploadCover, type CoverImage } from "../../services/covers";
import type { TemplateCatalogItem } from "../../types/template";
import CoverGrid from "./CoverGrid";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function HomeCover() {
  const {account, error, retry} = useAccount();
  const [images, setImages] = useState<CoverImage[]>([]), [share, setShare] = useState<CoverImage | null>(null);
  const [catalog, setCatalog] = useState<TemplateCatalogItem[]>([]);
  const [dragging, setDragging] = useState(false), [saving, setSaving] = useState(false), [progress, setProgress] = useState<number | null>(null);
  const initialized = useRef("");
  const busy = useRef(false);
  useEffect(() => {
    let active = true;
    void api<TemplateCatalogItem[]>("/v1/public/templates", "GET", undefined, false).then(value => {if (active) setCatalog(value);}).catch(profileFailure);
    return () => {active = false;};
  }, []);
  useEffect(() => {
    if (!account || initialized.current === account.home.id) return;
    initialized.current = account.home.id; setImages(account.home.covers.map(existingCover));
    setShare(account.home.shareCover ? existingCover(account.home.shareCover) : null);
  }, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home, template = catalog.find(item => item.id === home.templateId);
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0, headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  async function choose(sharing: boolean) {
    if (busy.current) return;
    busy.current = true;
    try {
      const selected = await Taro.chooseImage({count: sharing ? 1 : Math.min(9, 20 - images.length), sizeType: ["original"], sourceType: ["album"]});
      const files = await Promise.all(selected.tempFilePaths.map(coverFile));
      const valid = files.filter(file => file.size <= 30_720_000);
      for (let index = 0; index < valid.length; index++) {
        setProgress(Math.ceil(index / valid.length * 100));
        const uploaded = await uploadCover(valid[index]);
        setProgress(Math.ceil((index + 1) / valid.length * 100));
        if (sharing) {
          setProgress(null);
          const image = await Taro.getImageInfo({src: valid[index].path});
          const cropped = await Taro.cropImage({src: image.path, cropScale: "5:4"});
          setProgress(0); const cover = await uploadCover(await coverFile(cropped.tempFilePath)); setProgress(100); setShare(cover);
        } else setImages(previous => [...previous, uploaded]);
      }
      if (valid.length !== files.length) await Taro.showModal({title: "提示", content: "图片不能超过30M", showCancel: false, confirmText: "知道了"});
    } catch (failure) {
      const message = (failure as {errMsg?: string}).errMsg || "";
      if (!/^(chooseImage|cropImage):fail cancel$/.test(message)) profileFailure(failure);
    }
    finally {setProgress(null); busy.current = false;}
  }
  async function save() {
    if (busy.current) return;
    if (!images.length) return void Taro.showToast({title: "请先上传图片", icon: "none"});
    busy.current = true; setSaving(true);
    try {
      await saveCovers(images, share);
      void Taro.showToast({title: "保存成功", icon: "success"});
      setTimeout(() => void Taro.navigateBack(), 2000);
    } catch (failure) {profileFailure(failure); busy.current = false; setSaving(false);}
  }
  const disabled = saving || progress !== null;
  return <View className="home-template cover-editor">
    <BrandHeader home={home} title="封面图" hideBack={false} spacer={false} onBack={() => {if (dragging) setDragging(false); else if (!busy.current) void Taro.navigateBack();}} />
    <ScrollView className="p-indexcover" scrollY={!dragging} style={{paddingTop: `${headerHeight}px`}}>
      <View className="cover-txt">分享链接封面<Label className="subtitle">（比例<Label className="blue">5:4</Label>，最多上传1张）</Label></View>
      <View className="imgs-preview"><CoverGrid id="share-cover-grid" images={share ? [share] : []} maximum={1} disabled={disabled} onAdd={() => void choose(true)} onRemove={() => setShare(null)} onChange={items => setShare(items[0] || null)} onDragging={() => {}} /></View>
      <View className="cover-txt">首页轮播封面<Label className="subtitle">（当前模版“<Label className="blue">{template?.name}</Label>”，推荐宽高“<Label className="blue">{template?.recommendedRatio}</Label>”；长按拖动排序）</Label></View>
      <View className="imgs-preview"><CoverGrid id="carousel-cover-grid" images={images} maximum={20} disabled={disabled} onAdd={() => void choose(false)} onRemove={index => setImages(previous => previous.filter((_, i) => i !== index))} onChange={setImages} onDragging={value => {setDragging(value); if (value) void Taro.vibrateShort().catch(() => {});}} /></View>
      <View className="m-placeholder">说明：未上传分享链接封面时，默认以轮播封面首图作为链接封面</View>
    </ScrollView>
    <View className="btn-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View>
    {progress !== null && <View className="cover-upload-overlay"><View className="popup-mask" catchMove /><View className="popup-wrapper"><View className="upload-pop"><View className="upload-pop__title">正在上传</View><View className="upload-pop__process">已完成{progress}%</View><View className="process-wrapper"><View className="inner-process" style={{width: `${progress}%`}} /></View></View></View></View>}
  </View>;
}
