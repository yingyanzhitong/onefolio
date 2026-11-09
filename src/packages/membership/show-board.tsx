import {Button, Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {profileFailure} from "../../services/profile";
import "./details.scss";

export default function MembershipShowBoard() {
  return <View className="membership-detail">
    <View className="detail-title">主页码展牌</View>
    <View className="detail-caption">微信扫码直达小程序主页</View>
    <View className="board-preview"><View className="board-inner"><Image className="board-code-icon" src="/static/index/code-icon.png" /><View>你的品牌主页</View><View className="detail-caption">展示示意</View></View></View>
    <View className="detail-heading">小程序码名片</View>
    <View className="detail-copy">使用主页名片生成当前账号的小程序码，保存后可用于传单、海报或自行制作的线下展牌。主页需要先公开，访客才能扫码访问。</View>
    <Button className="detail-button" onClick={() => void Taro.navigateTo({url: "/packages/sharing/card"}).catch(profileFailure)}>生成主页名片</Button>
    <View className="detail-heading">定制实体展牌</View>
    <View className="detail-copy">实体物料定制服务正在接入。具体规格、价格、运费与售后安排将在开放时说明。</View>
    <Button className="feedback-button" openType="feedback">咨询展牌定制</Button>
  </View>;
}
