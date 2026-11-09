import {imageUrl} from "../../domain/image-url";
import {useRef} from "react";
import {Image, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {BrandHeader} from "../../components/home";
import PageState from "../../components/PageState";
import {useHomeCode} from "../../services/home-code";
import {useAccount} from "../../services/profile";
import {features} from "../../config/features";
import "../../templates/styles/compat.scss";
import "./card.scss";

export default function HomeCard() {
  const {account, error, retry} = useAccount();
  const {image, error: codeError, retry: retryCode} = useHomeCode(account?.home.id);
  const saving = useRef(false);
  if (!account) return <PageState error={error} retry={retry} />;
  async function save() {
    if ([0, 5].includes(account!.home.memberStatus ?? 0)) {
      const result = await Taro.showModal({title: "会员特权", content: "此功能为会员专属服务，请开通会员后使用", confirmText: "立即开通"});
      if (result.confirm) void Taro.navigateTo({url: "/packages/media/overview"});
      return;
    }
    if (!image || saving.current) return;
    saving.current = true;
    void Taro.showLoading({title: "加载中"});
    try {await Taro.saveImageToPhotosAlbum({filePath: image}); void Taro.showToast({title: "保存成功", icon: "none"});}
    catch {void Taro.showToast({title: "保存失败", icon: "none"});}
    finally {saving.current = false; void Taro.hideLoading();}
  }
  return <View className="home-template home-card p-card">
    <BrandHeader home={account.home} title="主页名片" dark hideBack={false} />
    <View className="qr-menu"><View className="btn subbtn">通用码</View>{features.dedicatedMiniProgram && <View className="btn" onClick={() => void Taro.showToast({title: "专属小程序暂未开放", icon: "none"})}>专属码</View>}</View>
    <View className="p-card__content"><View className="p-card__header"><Image className="avatar" mode="aspectFill" src={imageUrl(account.home.logo, 200)} /><View className="info"><View className="name">{account.home.name}</View><View className="address">{account.home.district || ""}</View></View></View><View className="spit" />
      <View className="p-card__img">{image ? <Image className="code" mode="scaleToFill" src={imageUrl(image, 600)} /> : <View className="code code-state" onClick={() => {if (codeError) retryCode();}}>{codeError || "小程序码加载中"}</View>}<View className="txt">扫码查看我的主页</View></View>
    </View>
    <View className="tips">提示：通用小程序码非永久有效，受微信平台规则、系统更新等影响可能失效，使用前请先扫码确认可以正常访问。</View>
    <View className="global-btn" onClick={() => void save()}>保存</View>
  </View>;
}
