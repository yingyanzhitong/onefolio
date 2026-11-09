import type {ReactNode} from "react";
import {View} from "@tarojs/components";
import "./work-popup.scss";
export default function WorkPopup({children,onClose}:{children:ReactNode;onClose:()=>void}) {
  return <View className="work-popup"><View className="popup-mask" onClick={onClose} catchMove/><View className="m-popup__wrapper bottom">{children}</View></View>;
}
