import {imageUrl} from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Image, ScrollView, Text, View } from "@tarojs/components";
import Taro, { useDidShow, useRouter } from "@tarojs/taro";
import OriginalTooltip from "../../components/OriginalTooltip";
import { getVisitors, mergeVisitorGroups } from "../../services/visitors";
import { session } from "../../services/api";
import type { VisitorGroup, VisitorRecord, VisitorReport } from "../../types/visitors";
import "./original.scss";

const unavailable = () => void Taro.showToast({title: "暂不可用", icon: "none"});
export default function Visitors() {
  const [report, setReport] = useState<VisitorReport | null>(null);
  const [groups, setGroups] = useState<VisitorGroup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [settingsTip, setSettingsTip] = useState(false);
  const [sourceTip, setSourceTip] = useState("");
  const [phone, setPhone] = useState("");
  const inFlight = useRef(false), started = useRef(false), page = useRef(0);
  const {params} = useRouter();
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  async function fetchPage(reset = false) {
    if (inFlight.current || (!reset && report && !report.hasMore)) return;
    inFlight.current = true; setLoading(true); setError("");
    try {
      const nextPage = reset ? 1 : page.current + 1;
      const next = await getVisitors(nextPage);
      setReport(next);
      setGroups(previous => reset ? next.visitorRecordResultVo.timeGroupVisitorRecordVos : mergeVisitorGroups(previous, next.visitorRecordResultVo.timeGroupVisitorRecordVos));
      page.current = nextPage;
    } catch {setError(session() ? "访客数据暂时无法加载" : "请先登录后查看访客数据");}
    finally {inFlight.current = false; setLoading(false);}
  }
  useDidShow(() => {if (!started.current) {started.current = true; void fetchPage(true);}});
  useEffect(() => {
    if (Taro.getStorageSync("tipVisite")) return;
    Taro.setStorageSync("tipVisite", true); setSettingsTip(true);
    const timer = setTimeout(() => setSettingsTip(false), 3000);
    return () => clearTimeout(timer);
  }, []);
  function showPhone(record: VisitorRecord) {
    if (!record.visitorVo.phone) return;
    if (!report?.isMember) {
      void Taro.showModal({title: "开通会员", content: "查看手机号为会员特权，请开通会员后使用", confirmText: "开通会员"}).then(result => {if (result.confirm) unavailable();});
    } else setPhone(current => current === record.id ? "" : record.id);
  }
  return <View className="original-visitors p-visite" onClick={() => {setSourceTip(""); setPhone("");}}>
    {phone && <View className="popover-mask" onClick={event => {event.stopPropagation(); setPhone("");}} />}
    <View className="m-header m-header__left" style={{height: `${headerHeight}px`, paddingTop: `${status}px`, backgroundImage: "url(/static/reference/index-bg.png)"}}>
      <Image className={params.isShare === "1" ? "home-icon" : "back-icon"} src={params.isShare === "1" ? "/static/common/home-icon__white.png" : "/static/common/back-white.png"} style={{top: `${capsule.top + capsule.height / 2}px`}} onClick={() => params.isShare === "1" ? void Taro.redirectTo({url: "/pages/home/index"}) : void Taro.navigateBack()} />
      <Text className="title" style={{top: `${capsule.top + capsule.height / 2}px`}}>访客数据</Text>
      <OriginalTooltip className="config-icon" content="点击查看访客设置" tip visible={settingsTip} onClick={() => {setSettingsTip(false); unavailable();}} style={{left: `${capsule.left - capsule.height - 8}px`, top: `${capsule.top}px`, width: `${capsule.height}px`, height: `${capsule.height}px`}}><Image className="subimg" src="/static/common/config-icon.png" style={{width: `${capsule.height}px`, height: `${capsule.height}px`}} /></OriginalTooltip>
    </View>
    <ScrollView className="scroll-body" scrollY onScrollToLower={() => void fetchPage()} style={{height: "100vh", paddingBottom: "48rpx"}}>
      <View className="heaader-bg" style={{backgroundImage: "url(/static/reference/index-bg.png)", height: `${headerHeight + 120}px`}} />
      <View className="visite-items" style={{paddingTop: `${headerHeight}px`}}>
        <View className="visite-item"><View className="label">总访问量</View><View className="value">{report?.totalVisits || 0}</View></View>
        <View className="visite-item"><View className="label">今日访客</View><View className="value"><Text>{report?.todaySeeVisitor || 0}</Text>{(report?.todayNewVisitor || 0) > 0 && <Text>+{report?.todayNewVisitor}</Text>}</View></View>
        <View className="visite-item"><View className="label">今日访问量</View><View className="value">{report?.todayVisits || 0}{(report?.addVisits || 0) > 0 && <Text>+{report?.addVisits}</Text>}</View></View>
      </View>
      <View className="visite-list">
        {groups.map(group => <View className="visite-date" key={group.dateTime}><View className="visite-title">{group.dateTime}</View>
          {group.visitorRecordInfos.map(record => <View className="visite-data" key={record.id} onClick={unavailable}>
            <View className="visite-data__body">
              <View className="popcover"><View className="render-popcover" onClick={event => {event.stopPropagation(); showPhone(record);}}><Image className="visite-avatar" mode="aspectFill" src={imageUrl(record.visitorVo.avatarUrl || "/static/reference/default-avatar.png", 200)} />{record.visitorVo.phone && <Image className="phone-icon" src="/static/worklist/phone-icon.png" />}</View>
                {phone === record.id && <View className="popover-wrap" onClick={event => {event.stopPropagation(); void Taro.setClipboardData({data: record.visitorVo.phone}); setPhone("");}}><View className="popover-txt">{record.visitorVo.phone}<Image className="copy-icon" src="/static/worklist/copy-icon.png" /></View></View>}
              </View>
              <View className="visite-data__info"><View className="name">{record.visitorVo.nickName}{record.visitorSource === 0 && <View className="sub"><OriginalTooltip content="通用小程序访客" visible={sourceTip === record.id} onClick={() => setSourceTip(current => current === record.id ? "" : record.id)}><View>通</View></OriginalTooltip></View>}{record.visitorVo.isBlack && <Image className="banned-icon" src="/static/common/banned-icon.png" />}</View><View className="label">{["访问", "分享", "点赞"][record.type] || "访问"}了{record.visitOrShareTypeName || "主页"}</View></View>
              <View className="time">{record.visitTime2}</View>
            </View><View className="visite-data__label">该访客共访问了<Text className="num">{record.visitorVo.total}</Text>次</View>
          </View>)}
        </View>)}
        {loading && <View className="visitor-state">加载中</View>}
        {error && <View className="visitor-state" onClick={() => void fetchPage(page.current === 0)}>{error}，点击重试</View>}
      </View>
    </ScrollView>
  </View>;
}
