import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {imageUrl} from "../../domain/image-url";
import { useEffect, useRef, useState } from "react";
import { Button, Image, ScrollView, Text, View } from "@tarojs/components";
import Taro, { useRouter } from "@tarojs/taro";
import OriginalTooltip from "../../components/OriginalTooltip";
import { blockVisitor, getVisitors, mergeVisitorGroups } from "../../services/visitors";
import {profileFailure} from "../../services/profile";
import { session } from "../../services/api";
import type { VisitorGroup, VisitorRecord, VisitorReport } from "../../types/visitors";
import "./original.scss";

const back = () => void Taro.navigateBack().catch(() => Taro.redirectTo({url: "/pages/home/index"}));
export default function Visitors() {
  const [report, setReport] = useState<VisitorReport | null>(null);
  const [groups, setGroups] = useState<VisitorGroup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sourceTip, setSourceTip] = useState("");
  const [phone, setPhone] = useState("");
  const inFlight = useRef(false), page = useRef(0), sequence = useRef(0), identity = useRef(""), failedReset = useRef(true);
  const blocking = useRef(false);
  const {params} = useRouter();
  const window = Taro.getWindowInfo(), capsule = Taro.getMenuButtonBoundingClientRect();
  const status = window.statusBarHeight || 0;
  const headerHeight = status + 2 * Math.max(capsule.top - status, 4) + capsule.height + 4;
  async function fetchPage(reset = false) {
    if (!reset && (inFlight.current || report && !report.hasMore)) return;
    const request = ++sequence.current, token = session()?.token || "";
    if (identity.current !== token) {
      identity.current = token; page.current = 0; setReport(null); setGroups([]); setPhone("");
    }
    if (!token) {inFlight.current = false; setLoading(false); setError("请先登录后查看浏览数据"); return;}
    inFlight.current = true; setLoading(true); setError("");
    try {
      const nextPage = reset ? 1 : page.current + 1;
      const next = await getVisitors(nextPage);
      if (request !== sequence.current || token !== session()?.token) return;
      setReport(next);
      setGroups(previous => reset ? next.visitorRecordResultVo.timeGroupVisitorRecordVos : mergeVisitorGroups(previous, next.visitorRecordResultVo.timeGroupVisitorRecordVos));
      page.current = nextPage;
    } catch {
      if (request === sequence.current) {failedReset.current = reset; setError(session() ? "浏览数据暂时无法加载，请重试" : "请先登录后查看浏览数据");}
    } finally {if (request === sequence.current) {inFlight.current = false; setLoading(false);}}
  }
  useRefreshOnShow(["visitor-blocks", "visitor-settings"], () => fetchPage(true));
  useEffect(() => () => {sequence.current++;}, []);
  function showPhone(record: VisitorRecord) {
    if (!record.visitorVo.phone) return;
    if (!report?.isMember) {
      void Taro.showModal({title: "开通会员", content: "查看手机号为会员特权，请开通会员后使用", confirmText: "开通会员"}).then(result => {if (result.confirm) void Taro.navigateTo({url: "/packages/membership/index"});});
    } else setPhone(current => current === record.id ? "" : record.id);
  }
  async function addToBlacklist(record: VisitorRecord) {
    if (blocking.current || record.visitorVo.isBlack) return;
    if (!record.visitorVo.blockable) {void Taro.showToast({title: "匿名访客无法加入黑名单", icon: "none"}); return;}
    blocking.current = true;
    const token = session()?.token;
    try {
      const answer = await Taro.showModal({title: "加入黑名单", content: "加入后，该访客登录此账号时将无法访问你的主页。", confirmText: "加入黑名单"});
      if (!answer.confirm || token !== session()?.token) return;
      await blockVisitor(record.visitorId);
      if (token === session()?.token) {await fetchPage(true); void Taro.showToast({title: "已加入黑名单", icon: "none"});}
    } catch (failure) {profileFailure(failure);}
    finally {blocking.current = false;}
  }
  return <View className="original-visitors p-visite" onClick={() => {setSourceTip(""); setPhone("");}}>
    {phone && <View className="popover-mask" onClick={event => {event.stopPropagation(); setPhone("");}} />}
    <View className="m-header m-header__left" style={{height: `${headerHeight}px`, paddingTop: `${status}px`, backgroundImage: "url(/static/reference/index-bg.png)"}}>
      <Button className="visitor-back" aria-label="返回" style={{top: `${capsule.top + capsule.height / 2 - 22}px`}} onClick={() => params.isShare === "1" ? void Taro.redirectTo({url: "/pages/home/index"}) : back()}><Image src={params.isShare === "1" ? "/static/common/home-icon__white.png" : "/static/common/back-white.png"} /></Button>
      <Text className="title" style={{top: `${capsule.top + capsule.height / 2}px`}}>浏览量</Text>
      <Button className="visitor-settings" aria-label="访客设置" style={{left: `${capsule.left - 52}px`, top: `${capsule.top + capsule.height / 2 - 22}px`}} onClick={() => void Taro.navigateTo({url: "/packages/visitor/settings"}).catch(profileFailure)}><Image src="/static/common/config-icon.png" /></Button>
    </View>
    <ScrollView className="scroll-body" scrollY onScrollToLower={() => void fetchPage()} refresherEnabled={Boolean(session())} refresherTriggered={loading && Boolean(report)} onRefresherRefresh={() => void fetchPage(true)} style={{height: "100vh"}}>
      <View className="heaader-bg" style={{backgroundImage: "url(/static/reference/index-bg.png)", height: `${headerHeight + 120}px`}} />
      <View className="visite-items" style={{paddingTop: `${headerHeight}px`}}>
        <View className="visite-item"><View className="label">总访问量</View><View className="value">{report ? report.totalVisits : "—"}</View></View>
        <View className="visite-item"><View className="label">今日访客</View><View className="value"><Text>{report ? report.todaySeeVisitor : "—"}</Text>{(report?.todayNewVisitor || 0) > 0 && <Text>+{report?.todayNewVisitor}</Text>}</View></View>
        <View className="visite-item"><View className="label">今日访问量</View><View className="value">{report ? report.todayVisits : "—"}{(report?.addVisits || 0) > 0 && <Text>+{report?.addVisits}</Text>}</View></View>
      </View>
      <View className="visite-list">
        {report && <View className="visitor-summary">累计访客 {report.visitorTotal} 人 · 按北京时间统计{groups.some(group => group.visitorRecordInfos.some(record => record.visitorVo.blockable)) && <Text> · 长按已登录访客可加入黑名单</Text>}</View>}
        {groups.map(group => <View className="visite-date" key={group.dateTime}><View className="visite-title">{group.dateTime}</View>
          {group.visitorRecordInfos.map(record => <View className="visite-data" key={record.id} onLongPress={() => void addToBlacklist(record)}>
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
        {error && <View className="visitor-state"><View>{error}</View><Button onClick={() => session() ? void fetchPage(failedReset.current) : back()}>{session() ? "重试" : "返回登录"}</Button></View>}
        {!loading && !error && report && groups.length === 0 && <View className="visitor-empty"><Image src="/static/show/empty-icon.png" /><View>暂无访问记录</View><Text>分享主页后，可在这里查看访客浏览记录</Text></View>}
        {!loading && !error && groups.length > 0 && <View className="visitor-state">{report?.hasMore ? "上拉加载更多" : "已显示全部访问记录"}</View>}
      </View>
    </ScrollView>
  </View>;
}
