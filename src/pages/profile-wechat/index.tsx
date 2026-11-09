import {imageUrl} from "../../domain/image-url";
import { useEffect, useState } from "react";
import { Image, Input, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import { changeBrandDraft, pickProfileImage, profileFailure, readBrandDraft, useAccount } from "../../services/profile";
import "./original.scss";

export default function ProfileWechat() {
  const {account, error, retry} = useAccount();
  const [wechat, setWechat] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (account) {
      const draft = readBrandDraft(account.home);
      setWechat(draft.wechat); setQrCode(draft.qrCode);
    }
  }, [account?.home.id]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home;
  async function upload() {
    if (uploading) return;
    setUploading(true);
    try {
      const file = await pickProfileImage();
      setQrCode(file.url);
      changeBrandDraft(home, {qrCode: file.url, qrCodeMediaId: file.id});
    } catch (failure) {profileFailure(failure);}
    finally {setUploading(false);}
  }
  async function remove() {
    const result = await Taro.showModal({title: "确定要删除吗？", confirmText: "确定", cancelText: "取消"});
    if (result.confirm) {setQrCode(""); changeBrandDraft(home, {qrCode: "", qrCodeMediaId: null});}
  }
  return <View className="source-wechat-page"><View className="p-wx">
    <View className="wx-title">微信号：<Input className="wx-input" value={wechat} placeholder="请输入你的微信号～" placeholderStyle="color: #999" onInput={event => {setWechat(event.detail.value); changeBrandDraft(home, {wechat: event.detail.value});}} /></View>
    {qrCode ? <View className="wx-code"><Image className="code-img" src={imageUrl(qrCode, 600)} /><View className="del-btn" onClick={() => void remove()}>删除</View></View> : <View className="upload-code" onClick={() => void upload()}><Image className="plus-icon" src="/static/index/plus-icon.png" /><View className="add-label">添加微信二维码</View></View>}
  </View></View>;
}
