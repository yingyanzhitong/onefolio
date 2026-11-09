import {useState} from "react";
import {View} from "@tarojs/components";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import {helpTopics} from "../../domain/help-center";
import "./settings.scss";

export default function HelpCenter() {
  const [expanded, setExpanded] = useState<number[]>([]);
  return <View className="settings-page help-center">
    <View className="section-title">常见问题</View>
    {helpTopics.map((item, index) => <OriginalFieldRow
      key={item.title}
      title={item.title}
      hideInput
      bordered
      description={expanded.includes(index) ? item.content : undefined}
      onClick={() => setExpanded(current => current.includes(index)
        ? current.filter(value => value !== index) : [...current, index])}
    />)}
  </View>;
}
