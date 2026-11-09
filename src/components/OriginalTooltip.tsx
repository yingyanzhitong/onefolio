import type { CSSProperties, ReactNode } from "react";
import { View } from "@tarojs/components";
import "./OriginalTooltip.scss";

export default function OriginalTooltip({content, visible, children, onClick, className = "", style, tip = false}: {content: string; visible: boolean; children: ReactNode; onClick?: () => void; className?: string; style?: CSSProperties; tip?: boolean}) {
  return <View className={`zb-tooltip ${className}`} style={style}>
    <View className="zb_tooltip_content" onClick={event => {event.stopPropagation(); onClick?.();}}>{children}</View>
    <View className="zb_tooltip__popper" style={{visibility: visible ? "visible" : "hidden", color: "#fff", lineHeight: tip ? "30rpx" : undefined, left: "50%", top: "calc(100% + 8px)", transform: "translateX(-50%)"}}>{content}<View className="zb_popper__icon zb_popper__up" style={{left: "calc(50% - 6px)"}} /></View>
  </View>;
}
