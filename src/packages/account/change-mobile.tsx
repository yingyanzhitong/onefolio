import {useState} from "react";
import {Button, Input, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import {smsUnavailableMessage} from "../../services/account-security";
import "./settings.scss";

export default function ChangeMobile() {
  const [phone, setPhone] = useState(""), [code, setCode] = useState("");
  return <View className="settings-page change-mobile-page">
    <OriginalFieldRow title="手机号" hideArrow bordered>
      <Input className="settings-input phone-input" type="number" maxlength={11} value={phone} placeholder="请输入手机号" onInput={event => setPhone(event.detail.value.replace(/\D/g, ""))} />
    </OriginalFieldRow>
    <OriginalFieldRow title="验证码" hideArrow bordered>
      <Input className="settings-input phone-input" type="number" maxlength={6} value={code} placeholder="请输入验证码" onInput={event => setCode(event.detail.value.replace(/\D/g, ""))} />
      <Button className="get-code" onClick={() => void Taro.showModal({title: "暂时无法获取验证码", content: smsUnavailableMessage, showCancel: false})}>获取验证码</Button>
    </OriginalFieldRow>
    <View className="settings-note">{smsUnavailableMessage}</View>
    <Button className="settings-button" disabled>确认换绑</Button>
  </View>;
}
