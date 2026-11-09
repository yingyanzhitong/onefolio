import {useEffect, useState} from "react";
import {Button, Image, Swiper, SwiperItem, Text, View} from "@tarojs/components";
import {Category, Clock, Footprint, Home, Instocks, Link, Order, Photograph, QrCode, User, Video} from "@nutui/icons-react-taro";
import Taro, {useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {useAccount, profileFailure} from "../../services/profile";
import {imageUrl} from "../../domain/image-url";
import {membershipAction, membershipBenefits, membershipLabel, membershipPlan, membershipPlans} from "../../domain/membership";
import WorkHeader, {workHeaderMetrics} from "../works/WorkHeader";
import WorkPopup from "../works/WorkPopup";
import "./index.scss";

const benefitIcons = {app: Home, templates: Category, storage: Instocks, video: Video, selection: Photograph, delivery: Photograph, packages: Order, booking: Clock, schedule: Clock, customers: User, visitors: Footprint, desktop: Home, official: Link, code: QrCode, team: User};

export default function Membership() {
  const {account, error, retry} = useAccount();
  const {params} = useRouter();
  const [selected, setSelected] = useState(membershipPlan(params.type ?? params.top).id - 1);
  const [notice, setNotice] = useState<2 | null>(null);
  useEffect(() => {
    if (account && params.type === undefined && params.top === undefined)
      setSelected(account.plan === "team" ? membershipPlans.length - 1 : Math.max(0, membershipPlans.findIndex(item => item.plan === account.plan)));
  }, [account?.home.id]);
  const {height, menu} = workHeaderMetrics();
  if (!account) return <PageState error={error} retry={retry} />;
  const level = membershipPlan(selected);
  const status = account.home.memberStatus ?? membershipPlans.find(item => item.plan === account.plan)?.id ?? 0;
  const action = membershipAction(account.plan, status, level);
  const currentIndex = account.plan === "team" ? 3 : membershipPlans.findIndex(item => item.plan === account.plan);
  const vipIcon = [0, 5].includes(status) ? "reference/vip-unopened.png" : ({basic: "reference/vip-basic.png", advanced: "reference/vip-advanced.png", professional: "reference/vip-professional.png", team: "common/team-vip.png"}[account.plan]);
  const open = (page: string) => void Taro.navigateTo({url: `/packages/membership/${page}`}).catch(profileFailure);
  function openCheckout(index: number) {
    if (![0, 5].includes(status) && index < currentIndex) {
      void Taro.showModal({title: "降级续费", content: "请在当前会员过期后，重新开通低版本会员。", showCancel: false});
      return;
    }
    open(`checkout?plan=${index}`);
  }
  return <View className="membership p-vipcenter" style={{paddingTop: `${height}px`}}>
    <WorkHeader>
      <Image className="back-icon" src="/static/common/back-icon.png" onClick={() => void Taro.navigateBack().catch(profileFailure)} />
      <Button className="service-btn" openType="feedback" style={{right: `${Taro.getWindowInfo().windowWidth - menu.left + 10}px`, height: `${menu.height}px`, top: `${menu.top}px`}}>联系反馈</Button>
    </WorkHeader>
    <View className="user-base" style={{backgroundImage: "url(/packages/membership/static/user-background.png)"}}>
      <View className="user-info">
        <View className="avatar"><Image className="avatar-img" mode="aspectFill" src={imageUrl(account.home.logo || "/static/reference/default-avatar.png", 200)} /><View className="vip-icon"><Image style={{width: "36rpx", height: "36rpx"}} src={`/static/${vipIcon}`} /></View></View>
        <View className="info"><View className="name">{account.home.name}</View><View className="label">{membershipLabel(account.plan, account.home)}</View></View>
      </View>
    </View>
    <Swiper className="m-swiper" current={selected} nextMargin="44rpx" previousMargin="44rpx" onChange={event => setSelected(event.detail.current)}>
      {membershipPlans.map(item => <SwiperItem className="swiper-item" key={item.id}>
        <View className={`card-inner ${["self", "self-pro", "business", "team"][item.id - 1]}`} style={{background: item.gradient}}>
          <View className="vip-name" style={{color: item.color}}>{item.name}</View>
          <View className="info" style={{color: item.color}}>{item.audience}</View>
          <View className="card-bottom"><View className="open-btn" style={{backgroundColor: "#fff", color: item.id === 3 ? "#862F35" : item.id === 4 ? "#000" : item.color}} onClick={() => openCheckout(item.id - 1)}>{membershipAction(account.plan, status, item)}</View></View>
        </View>
      </SwiperItem>)}
    </Swiper>
    <View className="section">
      <View className="section-name"><View className="title">服务权益</View><View className="sub" onClick={() => open("equity")}>权益对比<Image className="jump-icon" src="/static/common/jump-icon.png" /></View></View>
      <View className="special-items">{membershipBenefits(level).map(item => {
        const Icon = benefitIcons[item.id as keyof typeof benefitIcons];
        return <View className="special-item_wrap" key={item.id}><View className="special-item">
          <View className="benefit-icon"><Icon size={28} color="#c79751" /></View>
          <View className="special-item__right"><View className="name">{item.title}</View><View className="subname">{item.description}{item.id === "app" && <Text className="detail" onClick={() => open("display")}>详情</Text>}{item.id === "storage" && <Text className="detail" onClick={() => open("storage")}>扩容空间</Text>}{item.id === "code" && <Text className="detail" onClick={() => open("show-board")}>详情</Text>}</View></View>
        </View></View>;
      })}</View>
      <View className="availability-note">套餐权益按原版目录展示。在线选片、精修交付、客户管理及访客手机号等功能正在接入，实际可用功能以当前页面为准。</View>
    </View>
    <View className="notice-section">
      <View className="notice-title">注意事项</View>
      <View className="notice-item"><View className="notice-text">请勿上传违法违规或侵犯他人权益的内容</View><View className="notice-link" onClick={() => setNotice(2)}>了解更多</View></View>
    </View>
    <View className="fixed-btn" onClick={() => openCheckout(selected)}><View className="go-pay" style={{backgroundImage: "url(/packages/membership/static/pay-background.png)"}}><View className="go-pay__left">￥<Text className="price">{level.price}</Text><Text> /年</Text></View><View className="go-pay__right">{action}</View></View></View>
    {notice && <WorkPopup onClose={() => setNotice(null)}><View className="popup-wrap">
      <View className="closeicon" onClick={() => setNotice(null)}><Image src="/static/common/black-close.png" /></View>
      <View className="title">内容安全说明</View>
      <View className="notice-content">请确认上传内容具备合法来源及必要授权，避免发布虚假宣传、诈骗、色情、侵犯隐私或其他违法违规信息。涉及违规的内容和账号将依用户条款处理。</View>
      <View className="notice-btns"><Button className="btn-item btn-outline" openType="feedback">联系反馈</Button><View className="btn-item btn-primary" onClick={() => setNotice(null)}>知道了</View></View>
    </View></WorkPopup>}
  </View>;
}
