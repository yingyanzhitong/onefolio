import { useState } from "react";
import { Textarea, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { changeServiceDraft, readServiceDraft } from "../../services/service-packages";
import PageState from "../../components/PageState";
import "./description.scss";

const templates = ["1、拍摄原片大于1000张\n2、精修照片100张\n3、送电子相册\n4、定制U盘礼盒一个\n5、加修照片50元/张", "1、节假日请提前3天预约\n2、预约后24小时内取消，扣除实际消费总额20%\n3、如需发票，请线下联系商家获取"];
export default function ServiceDescription() {
  const draft = readServiceDraft();
  const [description, setDescription] = useState(draft?.description || ""), [tips, setTips] = useState(draft?.tips || "");
  if (!draft) return <PageState error="请从服务套餐编辑页进入" retry={() => void Taro.navigateBack()} />;
  async function save() {
    const current = readServiceDraft();
    if (!current || current.requestKey !== draft!.requestKey) return;
    changeServiceDraft({...current, description, tips});
    await Taro.navigateBack();
  }
  return <View className="service-page">
    {[{title: "服务详情", value: description, setter: setDescription, placeholder: "点击填写服务详情，比如套餐中服务内容，流程说明等"}, {title: "温馨提示", value: tips, setter: setTips, placeholder: "点击填写温馨提示，比如服务过程中的注意事项等"}].map((field, index) => <View className="section-item" key={field.title}>
      <View className="title">{field.title}<View className="use-module" onClick={() => field.setter(templates[index])}>使用模板</View></View>
      <View className="section-textarea"><View className="m-textarea"><Textarea className="textarea" maxlength={500} value={field.value} placeholder={field.placeholder} placeholderStyle="color:#bdbdbd" onInput={event => field.setter(event.detail.value)} /><View className="textarea-footer"><View className="footer-left" /><View className="limit">{field.value.length}/500</View></View></View></View>
    </View>)}
    <View className="global-btn" onClick={() => void save()}>保存</View>
  </View>;
}
