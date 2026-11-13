import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Button, Image, Input, Label, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {isAccountPhone} from "../../domain/auth";
import {session, uploadProfileImage} from "../../services/api";
import {coverFile} from "../../services/covers";
import {profileFailure, updateProfile} from "../../services/profile";
import "./common.scss";
import "./base-info.scss";

export default function BaseAccountInfo() {
  const devtools = Taro.getDeviceInfo().platform === "devtools";
  const [name, setName] = useState(""), [phone, setPhone] = useState(session()?.mobile || ""), [avatar, setAvatar] = useState<{id: string; url: string} | null>(null);
  const busy = useRef(false);
  useEffect(() => {void Taro.hideHomeButton().catch(() => {});}, []);
  async function uploadAvatar(path: string) {
    if (busy.current || !path) return;
    busy.current = true;
    try {setAvatar(await uploadProfileImage(await coverFile(path)));}
    catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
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
  async function save() {
    if (busy.current) return;
    if (!name || !avatar || phone && !isAccountPhone(phone)) return void Taro.showToast({title: "请补全信息", icon: "none"});
    busy.current = true;
    try {await updateProfile({name, phone, logoMediaId: avatar.id}); await Taro.navigateTo({url: "/pages/home/index"});}
    catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
  }
  return <View className="account-page account-base-info"><View className="p-baseinfo"><View className="m-avatar"><Button className="avatar-img" openType={devtools ? undefined : "chooseAvatar"} onClick={devtools ? () => void chooseLocalAvatar() : undefined} onChooseAvatar={event => void uploadAvatar(event.detail.avatarUrl)}>{avatar ? <Image className="avatar" src={imageUrl(avatar.url, 200)} mode="aspectFill" /> : <Image className="un-avatar" src="/packages/account/static/add.png" mode="aspectFill" />}</Button><View className="label-txt">上传主页头像/logo</View></View>
    <View className="form-content"><View className="m-input"><Label className="input-prefix">主页名称</Label><Input type="nickname" value={name} maxlength={100} placeholder="给主页起个好听的名字" placeholderStyle="color: #bdbdbd" onInput={event => setName(event.detail.value)} /></View><View className="m-input"><Label className="input-prefix">联系电话</Label><Input type="number" value={phone} maxlength={100} placeholder="让客户能及时与你联系" placeholderStyle="color: #bdbdbd" onInput={event => setPhone(event.detail.value.replace(/\D/g, ""))} /></View></View>
    <View className="global-btn" onClick={() => void save()}>保存并进入</View><View className="bottom-area"><Image src="/packages/account/static/bottom.png" /></View>
  </View></View>;
}
