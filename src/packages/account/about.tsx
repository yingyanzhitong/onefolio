import {Button, Image, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {APP_NAME} from "../../config/brand";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function About() {
  const version = Taro.getAccountInfoSync().miniProgram.version || process.env.TARO_APP_VERSION;
  const openLegal = (type: "terms" | "privacy") => void Taro.navigateTo({url: `/packages/account/legal?type=${type}`}).catch(profileFailure);
  return <View className="settings-page about-page">
    <View className="about-us">
      <Image className="logo-icon" src="/packages/account/static/app-icon.png" mode="aspectFit" />
      <View className="txt">{APP_NAME}</View>
      <View className="txt">{version}</View>
      <Button className="about-feedback" openType="feedback">意见反馈</Button>
    </View>
    <View className="protocol"><Text onClick={() => openLegal("terms")}>《用户条款》</Text><Text className="divider">|</Text><Text onClick={() => openLegal("privacy")}>《隐私政策》</Text></View>
  </View>;
}
