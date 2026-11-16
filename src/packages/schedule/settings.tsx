import {features} from "../../config/features";
import {useEffect, useRef, useState} from "react";
import {Button, Image, Slider, Switch, Text, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import PageState from "../../components/PageState";
import {api, getAccount} from "../../services/api";
import {defaultSettings, failure, getSettings, go, notice, root, useScheduleData, type Settings} from "./api";
import "./settings.scss";

export default function ScheduleSettings() {
  const {value, error, reload} = useScheduleData(() => Promise.all([getSettings(), getAccount()]));
  const [form, setForm] = useState<Settings>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false), initialized = useRef("");

  useEffect(() => {
    if (value && initialized.current !== value[1].home.id) {
      initialized.current = value[1].home.id;
      setForm(value[0]);
    }
  }, [value]);

  async function toggleBooking() {
    if (!value) return;
    const level = value[1].home.memberStatus ?? ({basic: 1, advanced: 2, professional: 3, team: 4}[value[1].plan] || 0);
    if (!form.onlineBooking && ![2, 3, 4].includes(level)) {
      const answer = await Taro.showModal({title: "高级版会员特权", content: "线上预约功能为高级版及以上会员功能，请升级会员后使用", confirmText: "立即升级"});
      if (answer.confirm) void Taro.navigateTo({url: "/packages/membership/index"});
      return;
    }
    setForm(current => ({...current, onlineBooking: current.onlineBooking ? 0 : 1}));
  }

  function toggleDay(day: string) {
    setForm(current => {
      const days = current.openSchedule.split(";").filter(Boolean);
      return {...current, openSchedule: (days.includes(day) ? days.filter(value => value !== day) : [...days, day]).join(";")};
    });
  }

  async function save() {
    if (busy.current) return;
    busy.current = true;setSaving(true);
    try {
      await api(root + "/settings", "PATCH", {openSchedule: form.openSchedule, dailySingleQuantity: form.dailySingleQuantity, onlineBooking: form.onlineBooking});
      notice("保存设置成功");
      await Taro.navigateBack();
    } catch (error) {
      failure(error);
    } finally {
      busy.current = false;setSaving(false);
    }
  }

  if (!value) return <PageState error={error} retry={() => void reload()}/>;
  return <View className="schedule-settings-page">
    <View className="schedule-settings-section">
      <View className="schedule-settings-title">开放档期</View>
      <View className="schedule-settings-weekdays">{"一二三四五六日".split("").map((label, index) => <Button key={label} className={form.openSchedule.split(";").includes(String(index + 1)) ? "selected" : ""} aria-label={`星期${label}`} aria-pressed={form.openSchedule.split(";").includes(String(index + 1))} onClick={() => toggleDay(String(index + 1))}>{label}</Button>)}</View>
    </View>
    <View className="schedule-settings-section">
      <View className="schedule-settings-title">接单设置</View>
      <View className="schedule-settings-row">
        <Text>每日接单量</Text>
        <View className="schedule-settings-quantity">
          <Slider className="schedule-settings-slider" activeColor="#3c72e2" blockSize={20} min={0} max={99} step={1} value={form.dailySingleQuantity} onChanging={event => setForm(current => ({...current, dailySingleQuantity: event.detail.value}))} onChange={event => setForm(current => ({...current, dailySingleQuantity: event.detail.value}))}/>
          <Text className="schedule-settings-value">{form.dailySingleQuantity === 99 ? "不限" : form.dailySingleQuantity}</Text>
        </View>
      </View>
      <Button className="schedule-settings-row schedule-settings-sessions" onClick={() => go("sessions")}>
        <Text>自定义场次</Text><Image className="schedule-settings-chevron" src="/static/common/jump-icon.png"/>
      </Button>
    </View>
    <View className="schedule-settings-note">每日饱和量已满时，会自动关闭当日所有档期。</View>
    {features.onlineBooking && <View className="schedule-settings-section schedule-settings-booking">
      <View><View>允许客户线上预约</View><View className="schedule-settings-description">客户可以通过小程序主页预约档期</View></View>
      <Switch checked={!!form.onlineBooking} color="#3c72e2" onChange={() => void toggleBooking()}/>
    </View>}
    <View className="schedule-settings-footer"><Button loading={saving} disabled={saving} onClick={() => void save()}>保存设置</Button></View>
  </View>;
}
