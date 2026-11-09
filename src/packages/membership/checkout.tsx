import {Button, View} from "@tarojs/components";
import Taro, {useRouter} from "@tarojs/taro";
import {membershipPlan} from "../../domain/membership";
import {profileFailure} from "../../services/profile";
import "./details.scss";

export default function MembershipCheckout() {
  const {params} = useRouter();
  const plan = membershipPlan(params.plan);
  return <View className="membership-detail membership-checkout">
    <View className="detail-title">{plan.name}会员</View>
    <View className="checkout-price">￥{plan.price}<View className="price-unit">/年</View></View>
    <View className="checkout-row"><View>套餐周期</View><View>12个月</View></View>
    <View className="checkout-row"><View>存储空间</View><View>{plan.space}G</View></View>
    <View className="checkout-row"><View>主页模板</View><View>{plan.templates}套</View></View>
    <View className="checkout-row" onClick={() => void Taro.navigateTo({url: "/packages/membership/equity"}).catch(profileFailure)}><View>完整权益</View><View className="detail-link">查看对比</View></View>
    <View className="detail-note">当前展示已确认的套餐价格，支付服务尚未开通。开通或升级前，请通过联系反馈确认实际可用功能。升级抵扣和剩余有效期计算将随正式支付服务提供。</View>
    <Button className="detail-button" disabled>支付服务尚未开通</Button>
    <Button className="feedback-button" openType="feedback">联系反馈</Button>
  </View>;
}
