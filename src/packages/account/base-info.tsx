import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Button, Form, Image, Input, Label, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {isAccountPhone} from "../../domain/auth";
import {cachedAccount, getAccount, session, uploadProfileImage} from "../../services/api";
import {coverFile} from "../../services/covers";
import {profileFailure, updateProfile} from "../../services/profile";
import "./common.scss";
import "./base-info.scss";

export default function BaseAccountInfo() {
  const devtools = Taro.getDeviceInfo().platform === "devtools";
  const [home] = useState(() => cachedAccount()?.home);
  const [name, setName] = useState(home?.name === "我的主页" ? "" : home?.name || "");
  const [phone, setPhone] = useState(home?.phone || session()?.mobile || ""), [avatar, setAvatar] = useState<{id: string; url: string} | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  useEffect(() => {void Taro.hideHomeButton().catch(() => {});}, []);
  async function uploadAvatar(path: string) {
    if (busy.current || !path) return;
    busy.current = true; setLoading(true);
    try {setAvatar(await uploadProfileImage(await coverFile(path)));}
    catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setLoading(false);}
  }
  async function chooseLocalAvatar() {
    if (busy.current) return;
    try {
      const selected = await Taro.chooseImage({count: 1, sourceType: ["album"], sizeType: ["original"]});
      await uploadAvatar(selected.tempFilePaths[0]);
    } catch (failure) {
      if (!((failure as {errMsg?: string}).errMsg || "").includes("cancel")) profileFailure(failure);
    }
  }
  async function save(fields: Record<string, string> = {}) {
    if (busy.current) return;
    const nickname = (fields.nickname || "").trim(), contactPhone = (fields.phone || "").trim();
    setName(nickname); setPhone(contactPhone);
    if (!nickname || !avatar && !home?.logo || contactPhone && !isAccountPhone(contactPhone)) return void Taro.showToast({title: "请补全头像和昵称，并检查联系电话", icon: "none"});
    busy.current = true; setLoading(true);
    try {
      await updateProfile({name: nickname, phone: contactPhone, ...(avatar ? {logoMediaId: avatar.id} : {})});
      await getAccount(true);
      await Taro.reLaunch({url: "/pages/home/index"});
    }
    catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setLoading(false);}
  }
  return <View className="account-page account-base-info"><Form className="p-baseinfo" onSubmit={event => void save(event.detail.value)}><View className="m-avatar"><Button className="avatar-img" disabled={loading} openType={devtools ? undefined : "chooseAvatar"} onClick={devtools ? () => void chooseLocalAvatar() : undefined} onChooseAvatar={event => void uploadAvatar(event.detail.avatarUrl)}>{avatar || home?.logo ? <Image className="avatar" src={imageUrl(avatar?.url || home?.logo || "", 200)} mode="aspectFill" /> : <Image className="un-avatar" src="/packages/account/static/add.png" mode="aspectFill" />}</Button><View className="label-txt">点击选择微信头像或上传logo</View></View>
    <View className="form-content"><View className="m-input"><Label className="input-prefix">昵称/主页名称</Label><Input name="nickname" type="nickname" value={name} maxlength={100} placeholder="点击使用微信昵称" placeholderStyle="color: #bdbdbd" onInput={event => setName(event.detail.value)} onBlur={event => setName(event.detail.value)} /></View><View className="m-input"><Label className="input-prefix">联系电话</Label><Input name="phone" type="number" value={phone} maxlength={100} placeholder="选填，方便客户联系" placeholderStyle="color: #bdbdbd" onInput={event => setPhone(event.detail.value.replace(/\D/g, ""))} /></View></View>
    <Button className="global-btn" formType="submit" loading={loading} disabled={loading}>保存并进入</Button><View className="bottom-area"><Image src="/packages/account/static/bottom.png" /></View>
  </Form></View>;
}
