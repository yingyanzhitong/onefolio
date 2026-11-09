import {imageUrl} from "../../domain/image-url";
import { Image, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import PageState from "../../components/PageState";
import { useAccount } from "../../services/profile";
import "./original.scss";

const sections = [
  [["品牌信息", "brand-info.png", "/pages/brand-info/index"]],
  [["主页模板", "index-module.png", "/pages/templates/index"], ["导航菜单", "navigator-menu.png", "/pages/navigation/index"]],
  [["主页封面", "index-cover.png", "/pages/home-cover/index"], ["作品展示", "work-room.png", "/pages/work-display/index"], ["套餐价目", "combo.png", "/packages/services/index"]],
  [["品牌介绍", "img-txt.png", "/pages/introduction/index"]],
];
export default function HomeManagement() {
  const {account, error, retry} = useAccount();
  if (!account) return <PageState error={error} retry={retry} />;
  const home = account.home;
  // 原版只提供服务端完成度字段，权重尚无可核验来源，保留未知状态。
  const completion = account.homePageCompletion;
  return <View className="p-editindex">
    <View className="m-module">
      <View className="process"><Image className="avatar" src={imageUrl(home.logo || "/static/reference/default-avatar.png", 200)} mode="aspectFill" /><View className="userinfo"><View className="name">{home.name}</View><View className="process-info">主页完成度{completion === undefined ? "—" : `${completion}%`}</View></View></View>
      <View className="process-wrap"><View className="process-groove"><View className="process-percent" style={{width: `${completion || 0}%`}} /></View><View className="preview-btn" onClick={() => void Taro.navigateTo({url: `/pages/portfolio/index?home=${encodeURIComponent(home.id)}&ownerPreview=1`})}>预览</View></View>
    </View>
    {sections.map((rows, group) => <View className="m-section" key={group}>{rows.map(([title, icon, route], index) => <OriginalFieldRow key={title} title={title} icon={`/static/index/${icon}`} hideInput bordered={index < rows.length - 1} onClick={() => route ? void Taro.navigateTo({url: route}) : void Taro.showToast({title: "暂不可用", icon: "none"})} />)}</View>)}
  </View>;
}
