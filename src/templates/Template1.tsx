import { View } from "@tarojs/components";
import type { TemplateProps } from "../types/home";
import { BrandHeader, Cover, SiteNav } from "../components/home";
import { openSchedule, openWorks } from "../components/home/actions";
export default function Template1({ home }: TemplateProps) {
  return (
    <>
      <BrandHeader home={home} title="" dark overlay backIcon="/static/common/back-icon.png" />
      <View className="p-main">
        <View className="box" />
        <View className="cover-wrap">
          <Cover home={home} />
        </View>
        <View className="info">
          <View
            className="more-btn"
            onClick={() => openWorks("", false, home.id)}
          >
            即刻前往
          </View>
          {home.scheduleVisible && <View className="public-schedule-link" onClick={() => openSchedule(home.id)}>查看档期</View>}
        </View>
      </View>
      <SiteNav home={home} dark />
    </>
  );
}
