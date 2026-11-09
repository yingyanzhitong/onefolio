import type { ReactNode } from "react";
import { Image, Input, Label, View } from "@tarojs/components";
import "@nutui/icons-react-taro/dist/style_icon.css";
import "./OriginalFieldRow.scss";

export default function OriginalFieldRow({title, icon, value, placeholder, bordered = false, hideInput = false, className = "", children, description, onClick, onInput, maxLength = -1, align = "left", hideArrow = false, disabled = false, inputType = "text", required = false}: {
  title: string;
  icon?: string;
  value?: string;
  placeholder?: string;
  bordered?: boolean;
  hideInput?: boolean;
  className?: string;
  children?: ReactNode;
  description?: ReactNode;
  onClick?: () => void;
  onInput?: (value: string) => void;
  maxLength?: number;
  align?: "left" | "right";
  hideArrow?: boolean;
  disabled?: boolean;
  inputType?: "text" | "number";
  required?: boolean;
}) {
  return <View className={`original-field-row horitical-wrap ${className} ${bordered ? "has-border" : ""}`}>
    <View className="horitical-item" onClick={onClick}>
      <Label className={required ? "horitical-item__left required" : "horitical-item__left"}>{icon && <Image className="icon" src={icon} mode="widthFix" />}{title}</Label>
      <View className="horitical-item__right">
        {children || (!hideInput && <Input className="input" type={inputType} value={value || ""} disabled={!onInput || disabled} maxlength={maxLength} onInput={event => onInput?.(event.detail.value)} placeholder={placeholder} placeholderStyle="color: #999" style={{textAlign: align, width: "492rpx"}} />)}
        {hideArrow ? <View className="jump-icon" /> : <Image className="jump-icon" src="/static/common/jump-icon.png" />}
      </View>
    </View>
    {description && <View className="horitical-item__introduce">{description}</View>}
  </View>;
}
