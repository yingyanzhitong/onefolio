import {imageUrl} from "../../domain/image-url";
import {Fragment, useEffect, useRef, useState} from "react";
import {Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {getOfficialAccountGuide, getOfficialAccountPaths} from "../../services/official-account";
import {session} from "../../services/api";
import {profileFailure} from "../../services/profile";
import PageState from "../../components/PageState";
import "./index.scss";

export default function OfficialAccountGuide() {
  const [images, setImages] = useState<string[]>([]), [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0), busy = useRef(false), mounted = useRef(true);
  useEffect(() => {
    let active = true;
    setError("");
    void getOfficialAccountGuide().then(value => {if (active) setImages(value.images);}).catch(failure => {if (active) setError(failure.message);});
    return () => {active = false;};
  }, [attempt]);
  useEffect(() => () => {mounted.current = false;}, []);
  async function generate() {
    if (busy.current) return;
    busy.current = true;
    const owner = session();
    try {
      const paths = owner ? await getOfficialAccountPaths() : {eligible: false};
      if (!mounted.current || session()?.token !== owner?.token) return;
      if (!paths.eligible) {
        const {confirm} = await Taro.showModal({title: "会员特权", content: "关联公众号为会员专属特权，请开通会员后使用", cancelText: "取消", confirmText: "立即开通"});
        if (confirm) void Taro.showToast({title: "会员中心尚未接通", icon: "none"});
        return;
      }
      await Taro.navigateTo({url: "/packages/official/paths"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
  }
  if (!images.length) return <PageState error={error} retry={() => setAttempt(value => value + 1)} />;
  return <View className="official-account-guide">
    {["什么是关联公众号？", "如何关联？", "自定义公众号菜单"].map((title, index) => <Fragment key={title}>
      <View className="title">{title}</View><Image className="image" mode="widthFix" src={imageUrl(images[index], 1000)} />
    </Fragment>)}
    <View className="global-btn" onClick={() => void generate()}>生成小程序路径</View>
  </View>;
}
