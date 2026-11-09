import { useEffect, useRef, useState } from "react";
import { Input, Label, ScrollView, View } from "@tarojs/components";
import Taro, { useDidShow, useRouter, useUnload } from "@tarojs/taro";
import PageState from "../../components/PageState";
import CoverGrid from "../../pages/home-cover/CoverGrid";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import { uploadProfileImage } from "../../services/api";
import { coverFile } from "../../services/covers";
import { profileFailure, useAccount } from "../../services/profile";
import { beginServiceDraft, changeServiceDraft, clearServiceDraft, getService, readServiceDraft, saveServiceDraft, type ServiceDraft } from "../../services/service-packages";
import "./edit.scss";

export default function ServiceEditor() {
  const {params} = useRouter(), {account, error, retry} = useAccount();
  const [draft, setDraft] = useState<ServiceDraft | null>(null), [failure, setFailure] = useState("");
  const [progress, setProgress] = useState<number | null>(null), [saving, setSaving] = useState(false), [dragging, setDragging] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const initialized = useRef(""), busy = useRef(false);
  useEffect(() => {
    if (!account || initialized.current === account.home.id) return;
    initialized.current = account.home.id;
    setDraft(null);
    let active = true;
    void (async () => {
      try {
        const service = params.id ? await getService(params.id) : undefined;
        if (!active) return;
        setDraft(beginServiceDraft(account.home.id, service));
        await Taro.setNavigationBarTitle({title: service ? "编辑服务套餐" : "新建服务套餐"});
      } catch (failure) {if (active) setFailure((failure as Error).message);}
    })();
    return () => {active = false;};
  }, [account?.home.id, params.id, attempt]);
  useDidShow(() => {const current = readServiceDraft(); if (current && current.homeId === account?.home.id) setDraft(current);});
  useUnload(clearServiceDraft);
  function update(patch: Partial<ServiceDraft>) {
    const current = readServiceDraft(); if (!current) return;
    const next = {...current, ...patch}; changeServiceDraft(next); setDraft(next);
  }
  async function choose() {
    if (busy.current || !draft) return;
    busy.current = true;
    try {
      const selected = await Taro.chooseMedia({count: Math.min(20, 30 - draft.images.length), sizeType: ["original"], mediaType: ["image"], sourceType: ["album"]});
      for (let index = 0; index < selected.tempFiles.length; index++) {
        const file = await coverFile(selected.tempFiles[index].tempFilePath);
        if (file.size > 20_480_000) {await Taro.showModal({title: "提示", content: "暂不支持上传大于20M图片，需在App完成，点击【确定】下载App"}); continue;}
        setProgress(Math.ceil(index / selected.tempFiles.length * 100));
        const uploaded = await uploadProfileImage(file, undefined, value => setProgress(Math.ceil((index + value / 100) / selected.tempFiles.length * 100)));
        const current = readServiceDraft()!;
        update({images: [...current.images, {key: uploaded.id, url: uploaded.url, reference: {mediaId: uploaded.id}}]});
      }
    } catch (failure) {if (!/chooseMedia:fail cancel/.test((failure as {errMsg?: string}).errMsg || "")) profileFailure(failure);}
    finally {setProgress(null); busy.current = false;}
  }
  async function save() {
    if (busy.current || !draft || !draft.name || !draft.images.length) return;
    if (account?.plan === "basic") {const {confirm} = await Taro.showModal({title: "高级版会员特权", content: "套餐为高级/专属版会员功能，请升级后使用", confirmText: "立即升级"}); if (confirm) await Taro.navigateTo({url: "/packages/membership/index"}).catch(profileFailure); return;}
    busy.current = true; setSaving(true);
    try {await saveServiceDraft(draft); void Taro.showToast({title: "发布成功", icon: "none"}); setTimeout(() => void Taro.navigateBack(), 1000);}
    catch (failure) {profileFailure(failure); busy.current = false; setSaving(false);}
  }
  if (!account || !draft) return <PageState error={error || failure} retry={() => {initialized.current = ""; setFailure(""); setAttempt(value => value + 1); retry();}} />;
  const disabled = saving || progress !== null;
  return <View className="service-page">
    {account.plan === "basic" && <View className="vip-info">服务套餐为高级版及以上会员功能，请开通后使用<Label className="open" onClick={() => void Taro.navigateTo({url: "/packages/membership/index?type=1"})}>立即开通</Label></View>}
    <ScrollView className="p-content" scrollY={!dragging}>
      <View className="section"><View className="border"><View className="m-input"><Input value={draft.name} maxlength={18} placeholder="输入套餐名称" placeholderStyle="color:#bdbdbd" onInput={event => update({name: event.detail.value})} /></View></View><View className="img-wrap"><CoverGrid id="service-image-grid" images={draft.images} maximum={30} disabled={disabled} firstCover onAdd={() => void choose()} onRemove={index => update({images: draft.images.filter((_, i) => i !== index)})} onChange={images => update({images})} onDragging={setDragging} /></View></View>
      <View className="section hide-right"><OriginalFieldRow title="总价" value={draft.amount} inputType="number" align="right" placeholder="输入总价，不填代表“面议”" bordered hideArrow onInput={amount => update({amount})} /><OriginalFieldRow title="定金" value={draft.deposit} inputType="number" align="right" placeholder="输入定金，不填代表“全款”" hideArrow onInput={deposit => update({deposit})} /></View>
      <View className="section hide-right"><OriginalFieldRow title="公开" bordered hideArrow hideInput><View className="evan-switch" style={{backgroundColor: draft.published ? "#3C72E2" : "#f5f5f5"}} onClick={() => {update({published: !draft.published}); void Taro.showToast({title: `已${draft.published ? "隐藏" : "公开"}服务套餐`, icon: "none"});}}><View className="evan-switch__circle" style={{transform: draft.published ? "translateX(20px)" : "translateX(0)"}} /></View></OriginalFieldRow><OriginalFieldRow title="补充说明" placeholder="去设置" align="right" onClick={() => void Taro.navigateTo({url: "/packages/services/description"})} /></View>
    </ScrollView>
    <View className="btn-wrap"><View className={`global-btn ${!draft.name || !draft.images.length || disabled ? "disable" : ""}`} onClick={() => void save()}>保存</View></View>
    {progress !== null && <View className="upload-overlay"><View className="popup-mask" catchMove /><View className="m-popup__wrapper center"><View className="upload-pop"><View className="upload-pop__title">正在上传</View><View className="upload-pop__process">已完成{progress}%</View><View className="process-wrapper"><View className="inner-process" style={{width: `${progress}%`}} /></View></View></View></View>}
  </View>;
}
