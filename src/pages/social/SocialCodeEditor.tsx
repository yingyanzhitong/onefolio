import {imageUrl} from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import { uploadProfileImage, type LocalMediaFile } from "../../services/api";
import { beginBrandDraft, brandDraftPatch, chooseProfileImage, profileFailure, updateProfile, useAccount } from "../../services/profile";
import "./upload.scss";

export default function SocialCodeEditor({kind}: {kind: "redbook" | "douyin"}) {
  const {account, error, retry} = useAccount();
  const [code, setCode] = useState("");
  const [file, setFile] = useState<LocalMediaFile | null>(null);
  const [uploaded, setUploaded] = useState<{id: string; url: string} | null>(null);
  const [saving, setSaving] = useState(false);
  const draftState = useRef({homeId: "", dirty: false});
  const field = kind === "redbook" ? "redbookQr" : "douyinQr";
  useEffect(() => {
    if (!account) return;
    if (draftState.current.homeId !== account.home.id) {
      draftState.current = {homeId: account.home.id, dirty: false};
      setFile(null); setUploaded(null);
    }
    if (!draftState.current.dirty) setCode(account.home[field] || "");
  }, [account?.home.id, account?.home[field], field]);
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home;
  async function choose() {
    if (saving) return;
    try {const selected = await chooseProfileImage(); draftState.current.dirty = true; setFile(selected); setUploaded(null); setCode(selected.path);}
    catch (failure) {profileFailure(failure);}
  }
  function remove() {if (!saving) {draftState.current.dirty = true; setCode(""); setFile(null); setUploaded(null);}}
  async function save() {
    if (saving) return;
    if (!file && code.startsWith("http")) return void Taro.navigateBack();
    setSaving(true);
    try {
      let image = uploaded;
      if (file && !image) {image = await uploadProfileImage(file); setUploaded(image);}
      const key = kind === "redbook" ? "redbookQrMediaId" : "douyinQrMediaId";
      const saved = await updateProfile({...brandDraftPatch(home), [key]: image?.id || null});
      beginBrandDraft(saved.home);
      void Taro.showToast({title: "保存成功", icon: "success"});
      setTimeout(() => void Taro.navigateBack(), 1000);
    } catch (failure) {profileFailure(failure); setSaving(false);}
  }
  return <View className="source-social-upload"><View className="p-social-upload">
    {code ? <View className="preview-area"><Image className="code-img" src={imageUrl(code, 600)} mode="aspectFill" /><Image className="del-icon" src="/static/common/del.png" onClick={remove} /></View> : <View className="upload-card"><View className="upload-area" onClick={() => void choose()}><View className="upload-box"><View className="plus-icon">+</View></View><View className="upload-text">上传{kind === "redbook" ? "小红书" : "抖音"}二维码</View></View></View>}
    <View className="btn-wrap"><View className="global-btn" onClick={() => void save()}>保存</View></View>
  </View></View>;
}
