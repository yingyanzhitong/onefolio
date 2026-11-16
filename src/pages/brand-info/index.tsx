import { useEffect, useRef, useState } from "react";
import { Image, Label, Picker, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader, MediaImage } from "../../components/home";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import {choosePlace} from "../../services/location";
import {session} from "../../services/api";
import { beginBrandDraft, brandDraftPatch, pickProfileImage, profileFailure, readBrandDraft, updateProfile, useAccount, type ProfilePatch } from "../../services/profile";
import "../../templates/styles/compat.scss";
import "./original.scss";

export default function BrandInformation() {
  const {account, error, retry} = useAccount();
  const initialized = useRef("");
  const [saving, setSaving] = useState(false);
  const locating = useRef(false);
  const [, refreshDraft] = useState(0);
  useEffect(() => {
    if (account && initialized.current !== account.home.id) {
      initialized.current = account.home.id;
      beginBrandDraft(account.home);
      refreshDraft(value => value + 1);
    }
  }, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home, draft = readBrandDraft(home);
  const region = (home.district || "").split(",").filter(Boolean);
  const regionLabel = region.join("-");
  const social = Boolean(draft.redbookQr || draft.douyinQr || draft.finderUserName);
  const open = (page: string) => void Taro.navigateTo({url: `/pages/${page}/index`});
  async function saveBack() {
    if (saving) return;
    const patch = brandDraftPatch(home);
    setSaving(true);
    try {
      if (Object.keys(patch).length) await updateProfile(patch);
      await Taro.navigateBack();
    } catch (failure) {profileFailure(failure); setSaving(false);}
  }
  async function avatar() {
    if (saving) return;
    setSaving(true);
    try {
      const image = await pickProfileImage();
      await updateProfile({logoMediaId: image.id});
      retry();
      void Taro.showToast({title: "设置成功", icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {setSaving(false);}
  }
  async function update(patch: ProfilePatch) {
    if (saving) return;
    setSaving(true);
    try {await updateProfile(patch); retry(); void Taro.showToast({title: "设置成功", icon: "none"});}
    catch (failure) {profileFailure(failure);}
    finally {setSaving(false);}
  }
  async function location() {
    if (locating.current || saving) return;
    locating.current = true;
    const owner = session()?.token;
    try {
      const value = await choosePlace(home.latitude ?? undefined, home.longitude ?? undefined);
      if (value && owner === session()?.token) await update({address: value.name || value.address, latitude: value.latitude, longitude: value.longitude});
    } catch (failure) {if (owner === session()?.token) profileFailure(failure);}
    finally {locating.current = false;}
  }
  return <View className="home-template p-indexinfo">
    <BrandHeader home={home} title="品牌信息" hideBack={false} onBack={() => void saveBack()} />
    <View className="logo-wrap" onClick={() => void avatar()}>{home.logo && <MediaImage className="logo" src={home.logo} imageTransform="?imageView2/1/w/200/q/75" />}<View className="replace-icon">更换</View></View>
    <OriginalFieldRow title="主页名称" value={home.name} bordered onClick={() => open("profile-name")} />
    <View className="split-space" />
    <OriginalFieldRow title="联系电话" value={home.phone} placeholder="请填写手机号" bordered onClick={() => open("profile-phones")} />
    <OriginalFieldRow title="联系微信" value={draft.wechat} placeholder="填写对外联系微信号" bordered onClick={() => open("profile-wechat")} />
    <OriginalFieldRow title="社交媒体" onClick={() => open("social")}><View className="social-icons-wrap">{!social && <Label className="social-placeholder">展示其他社交账号</Label>}{draft.redbookQr && <Image className="social-icon-item" src="/static/common/xiaohongshu.png" />}{draft.douyinQr && <Image className="social-icon-item" src="/static/common/douyin.png" />}{draft.finderUserName && <Image className="social-icon-item" src="/static/common/sph.png" />}</View></OriginalFieldRow>
    <View className="split-space" />
    <OriginalFieldRow title="服务地区" bordered><View className="field-value-wrap"><View className="area-wrap"><Picker mode="region" value={region} onChange={event => void update({district: event.detail.value.join(",")})}><View className={`placeholder-area ${regionLabel ? "has-value" : ""}`}>{regionLabel || "选择省份城市"}</View></Picker></View>{regionLabel && <Image className="clear-icon" src="/static/brand/del.png" onClick={event => {event.stopPropagation(); void update({district: ""});}} />}</View></OriginalFieldRow>
    <OriginalFieldRow title="地址定位" bordered onClick={() => void location()}><View className="field-value-wrap"><Label className={home.address ? "area-value" : "area-placeholder"}>{home.address || "点击选择定位"}</Label>{home.address && <Image className="clear-icon" src="/static/brand/del.png" onClick={event => {event.stopPropagation(); void update({address: "", latitude: null, longitude: null});}} />}</View></OriginalFieldRow>
    <View className="split-space" />
    <OriginalFieldRow title="一句话简介" value={draft.synopsis} placeholder="填写主页或品牌介绍" onClick={() => open("profile-intro")} />
    <View className="split-space" />
    <OriginalFieldRow title="品牌介绍" hideInput onClick={() => open("introduction")} />
  </View>;
}
