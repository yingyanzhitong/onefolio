import {Button, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {smsUnavailableMessage} from "../../services/account-security";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function ForgotPassword() {
  return <View className="settings-page">
    <View className="settings-note">{smsUnavailableMessage}</View>
    <Button className="settings-button" onClick={() => void Taro.navigateTo({url: "/packages/account/login-select"}).catch(profileFailure)}>使用微信一键登录</Button>
  </View>;
}
