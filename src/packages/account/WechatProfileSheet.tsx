import {useEffect, useRef, useState} from "react";
import {Button, Form, Image, Input, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {imageUrl} from "../../domain/image-url";
import {getAccount, session, uploadProfileImage, type Account} from "../../services/api";
import {coverFile} from "../../services/covers";
import {updateProfile} from "../../services/profile";
import "./WechatProfileSheet.scss";

export default function WechatProfileSheet({account, onClose, onSaved}: {
  account: Account;
  onClose: () => void;
  onSaved: (value: Account) => void;
}) {
  const [name, setName] = useState(account.home.name === "我的主页" ? "" : account.home.name);
  const [avatarPath, setAvatarPath] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const busy = useRef(false), alive = useRef(true);
  const uploaded = useRef<{path: string; id: string}>();
  const devtools = Taro.getDeviceInfo().platform === "devtools";
  useEffect(() => () => {alive.current = false;}, []);

  function close() {
    if (busy.current) return;
    void Taro.hideKeyboard();
    onClose();
  }
  async function chooseLocalAvatar() {
    if (busy.current) return;
    try {
      const image = await Taro.chooseImage({count: 1, sourceType: ["album"], sizeType: ["original"]});
      if (alive.current && image.tempFilePaths[0]) {setAvatarPath(image.tempFilePaths[0]); setError("");}
    } catch (failure) {
      const value = failure as {message?: string; errMsg?: string};
      if (alive.current && !/cancel/.test(value.errMsg || "")) setError(value.message || "头像选择失败，请重试");
    }
  }
  async function save(fields: Record<string, string> = {}) {
    if (busy.current) return;
    const nickname = (fields.nickname || "").trim();
    setName(nickname);
    if (!nickname || !avatarPath && !account.home.logo) {setError("请选择头像并填写昵称"); return;}
    const current = session();
    if (!current || current.homeId !== account.home.id) {setError("登录状态已变化，请重新登录"); return;}
    busy.current = true; setSaving(true); setError("");
    try {
      if (avatarPath && uploaded.current?.path !== avatarPath) {
        const image = await uploadProfileImage(await coverFile(avatarPath));
        uploaded.current = {path: avatarPath, id: image.id};
      }
      if (session()?.token !== current.token) throw new Error("登录状态已变化，请重新登录");
      await updateProfile({name: nickname, ...(avatarPath ? {logoMediaId: uploaded.current!.id} : {})});
      const value = await getAccount(true);
      if (alive.current && session()?.token === current.token) {void Taro.hideKeyboard(); onSaved(value);}
    } catch (failure) {
      if (alive.current) setError((failure as Error).message || "保存失败，请重试");
    } finally {
      busy.current = false;
      if (alive.current) setSaving(false);
    }
  }
  const avatar = avatarPath || account.home.logo;
  return <View className="wechat-profile-layer" catchMove>
    <View className="wechat-profile-mask" onClick={close} />
    <View className="wechat-profile-sheet" role="dialog" aria-label="设置头像和昵称" style={{bottom: `${keyboardHeight}px`}}>
      <View className="wechat-profile-header"><Text>设置头像和昵称</Text><Button className="wechat-profile-close" aria-label="关闭" disabled={saving} onClick={close}>×</Button></View>
      <View className="wechat-profile-description">用于你的个人资料和对外展示的主页</View>
      <Form onSubmit={event => void save(event.detail.value)}>
        <View className="wechat-profile-avatar-row"><Text>头像</Text><Button className="wechat-profile-avatar" aria-label="选择微信头像" disabled={saving} openType={devtools ? undefined : "chooseAvatar"} onClick={devtools ? () => void chooseLocalAvatar() : undefined} onChooseAvatar={event => {setAvatarPath(event.detail.avatarUrl); setError("");}}>
          <Image src={avatarPath || imageUrl(avatar || "/static/reference/default-avatar.png", 200)} mode="aspectFill" />
          <Text>选择头像</Text>
        </Button></View>
        <View className="wechat-profile-name-row"><Text>昵称</Text><Input className="wechat-profile-name" name="nickname" type="nickname" value={name} maxlength={100} disabled={saving} placeholder="点击使用微信昵称" adjustPosition={false} onKeyboardHeightChange={event => setKeyboardHeight(event.detail.height)} onInput={event => {setName(event.detail.value); setError("");}} onBlur={event => {setName(event.detail.value); setKeyboardHeight(0);}} /></View>
        {error && <View className="wechat-profile-error" role="alert">{error}</View>}
        <Button className="wechat-profile-save" formType="submit" loading={saving} disabled={saving}>保存并继续</Button>
        <Button className="wechat-profile-skip" disabled={saving} onClick={close}>暂不设置</Button>
      </Form>
    </View>
  </View>;
}
