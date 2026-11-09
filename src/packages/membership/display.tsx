import {Image, View} from "@tarojs/components";
import {APP_NAME} from "../../config/brand";
import {features} from "../../config/features";
import "./details.scss";

export default function MembershipDisplay() {
  return <View className="membership-detail">
    <View className="detail-title">通用展示小程序</View>
    <View className="app-examples"><View className="app-example"><Image src="/packages/account/static/app-icon.png" /><View>{APP_NAME}</View><View className="detail-caption">通用小程序</View></View>{features.dedicatedMiniProgram && <View className="app-example"><View className="custom-app-icon">品牌</View><View>你的品牌名称</View><View className="detail-caption">专属小程序</View></View>}</View>
    <View className="detail-heading">通用小程序</View>
    <View className="detail-copy">多位创作者共用{APP_NAME}小程序，分享时统一显示小程序名称和图标。你可以设置自己的主页名称、头像、作品和联系信息。</View>
    {features.dedicatedMiniProgram && <><View className="detail-heading">专属小程序</View>
    <View className="detail-copy">使用商家自己的小程序账号，可自定义小程序名称和图标。需要单独注册，并按微信要求完成认证及备案。</View>
    <View className="detail-note">独立小程序服务正在接入。会员套餐中的对应权益以实际开通说明为准。</View></>}
  </View>;
}
