import { Button, Image, Label, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { useState } from "react";
import { MediaImage } from "../../components/home";
import type { ServicePackage } from "../../types/home";
import { deleteService } from "../../services/service-packages";
import { profileFailure } from "../../services/profile";

export default function ServiceRows({items, homeId, onDeleted}: {items: ServicePackage[]; homeId: string; onDeleted: () => void}) {
  const [menu, setMenu] = useState("");
  async function remove(item: ServicePackage) {
    setMenu("");
    const answer = await Taro.showModal({title: "是否确认删除套餐？"});
    if (!answer.confirm) return;
    try {await deleteService(item.id); onDeleted();}
    catch (error) {profileFailure(error);}
  }
  return <View className="combo-list">
    {items.map(item => <View className="combo-list__item" key={item.id}>
        <View className="combo-item" onClick={() => void Taro.navigateTo({url: `/packages/services/detail?home=${encodeURIComponent(homeId)}&id=${encodeURIComponent(item.id)}&ownerPreview=1`})}>
        <View className="combo-img"><MediaImage src={item.cover} imageTransform="?imageView2/1/w/200/q/75" style={{height: "108rpx", width: "108rpx", borderRadius: "8rpx"}} /></View>
        <View className="combo-content"><View className="title">{item.name}{item.published === false && <Image className="lock-icon" src="/static/index/lock-icon.png" />}</View><View className="price">{Boolean(item.amount) && <Label>￥</Label>}{item.amount || "价格面议"}</View></View>
      </View>
      <View className="do-items">
        <View className="popcover"><View className="dots" onClick={() => setMenu(item.id)}>{[0, 1, 2].map(index => <View className="dot" key={index} />)}</View>
          {menu === item.id && <><View className="popover-mask" onClick={() => setMenu("")} /><View className="popover-wrap"><View className="popover-txt" onClick={() => void remove(item)}>删除</View></View></>}
        </View>
        <View className="do-btns"><View className="do-btn" onClick={() => void Taro.navigateTo({url: `/packages/services/edit?id=${encodeURIComponent(item.id)}`})}>编辑</View><Button className="do-btn" data-id={item.id} openType="share">分享</Button></View>
      </View>
    </View>)}
  </View>;
}
