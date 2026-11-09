import {imageUrl} from "../../domain/image-url";
import { useEffect, useState } from "react";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { BrandHeader } from "../../components/home";
import PageState from "../../components/PageState";
import { api } from "../../services/api";
import { useAccount } from "../../services/profile";
import "../../templates/styles/compat.scss";
import "./intro.scss";

export default function MultipleWorkMenusGuide() {
  const {account, error: accountError, retry: retryAccount} = useAccount();
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setError("");
    void api<{imageUrl: string}>("/v1/public/navigation-guide", "GET", undefined, false)
      .then(result => {if (current) setImage(result.imageUrl);})
      .catch((failure: Error) => {if (current) setError(failure.message);});
    return () => {current = false;};
  }, [attempt]);
  if (!account || !image || error) return <PageState error={accountError || error} retry={() => {retryAccount(); setAttempt(value => value + 1);}} />;
  return <View className="home-template multiple-work-guide container">
    <BrandHeader home={account.home} title="什么是多作品菜单？" dark overlay hideBack={false} spacer={false} />
    <Image className="image" src={imageUrl(image, 1200)} mode="widthFix" onError={() => setError("说明图片加载失败，请重试")} />
    <View className="txt">创建多作品菜单，可在小程序主页中，增加多个用于展示作品的菜单页面（如分客片、样片）</View>
    <View className="btn" onClick={() => void Taro.navigateBack()}>知道了</View>
  </View>;
}
