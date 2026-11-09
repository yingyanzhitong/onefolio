import {Image, Label, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {profileFailure} from "../../services/profile";

export default function Agreement({accepted, tips, onChange}: {accepted: boolean; tips: boolean; onChange: (value: boolean) => void}) {
  return <View className={`login-protocal ${tips ? "tips" : ""}`}><View className="check-box" onClick={() => onChange(!accepted)}><Image src={accepted ? "/static/common/check-on.png" : "/static/common/check-off.png"} /></View>已阅读并同意<Label className="tag" onClick={() => void Taro.navigateTo({url: "/packages/account/legal?type=terms"}).catch(profileFailure)}>《用户条款》</Label>和<Label className="tag" onClick={() => void Taro.navigateTo({url: "/packages/account/legal?type=privacy"}).catch(profileFailure)}>《隐私政策》</Label></View>;
}
