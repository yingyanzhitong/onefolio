import { useEffect, useRef, useState } from "react";
import { Button, Picker, Switch, Text, View } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { api, session } from "../../services/api";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import { profileFailure } from "../../services/profile";
import "./tools.scss";
import "./reminders.scss";
interface Kind {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  templateId: string;
  credits: number;
}
interface Settings {
  leadMinutes: number;
  items: Kind[];
}
interface History {
  id: number;
  title: string;
  state: string;
  createdAt: number;
  resultCode: string;
}
const states: Record<string, string> = {
  pending: "等待发送",
  waiting: "等待订阅授权",
  sending: "发送中",
  sent: "已送达微信",
  failed: "发送失败",
  uncertain: "送达结果待确认",
  skipped: "已取消或到期",
};
export default function Reminders() {
  const [settings, setSettings] = useState<Settings | null>(null),
    [history, setHistory] = useState<History[]>([]),
    [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const locked = useRef(false);
  const sequence = useRef(0), owner = useRef(session()?.token);
  async function load() {
    const request = ++sequence.current, token = session()?.token;
    if (owner.current !== token) {owner.current = token; setSettings(null); setHistory([]);}
    try {
      const [next, result] = await Promise.all([
        api<Settings>("/v1/me/wechat-reminders"),
        api<{ items: History[] }>("/v1/me/wechat-reminders/history"),
      ]);
      if (request !== sequence.current || token !== session()?.token) return;
      setSettings(next);
      setHistory(result.items);
      setError("");
    } catch (failure) {
      if (request === sequence.current) setError((failure as Error).message);
    }
  }
  useRefreshOnShow(["wechat-reminders"], load);
  useEffect(() => () => {sequence.current++;}, []);
  async function update(input: Record<string, unknown>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(String(input.kind || "lead"));
    try {
      setSettings(
        await api<Settings>("/v1/me/wechat-reminders", "PATCH", input),
      );
    } catch (failure) {
      profileFailure(failure);
    } finally {
      locked.current = false;
      setBusy("");
    }
  }
  async function subscribe(kind: Kind) {
    if (locked.current || !kind.templateId) return;
    locked.current = true;
    setBusy(kind.id);
    try {
      // 必须直接在点击事件内调用，微信只允许用户主动订阅一次性消息。
      const consent = (await Taro.requestSubscribeMessage({
        tmplIds: [kind.templateId],
      } as Taro.requestSubscribeMessage.Option)) as Taro.requestSubscribeMessage.SuccessCallbackResult;
      if (consent[kind.templateId] !== "accept") {
        void Taro.showToast({
          title: "尚未获得订阅授权，可在微信设置中重新开启",
          icon: "none",
        });
        return;
      }
      const { code } = await Taro.login();
      await api("/v1/me/wechat-reminders/authorize", "POST", {
        kind: kind.id,
        templateId: kind.templateId,
        code,
        requestKey: `${Date.now()}-${Math.random().toString(36).slice(2)}-subscribe`,
      });
      await load();
      void Taro.showToast({ title: "已订阅一次提醒", icon: "success" });
    } catch (failure) {
      profileFailure(failure);
    } finally {
      locked.current = false;
      setBusy("");
    }
  }
  return (
    <View className="tools-page">
      <View className="tools-heading">微信提醒</View>
      <View className="tools-subtitle">
        通过本小程序订阅消息接收提醒。每次同意可接收一条消息，同一模板的额度在相关场景间共用。开启开关后仍需点击订阅。
      </View>
      {error && (
        <View className="tools-card">
          <Text>{error}</Text>
          <Button onClick={() => void load()}>重试</Button>
        </View>
      )}
      {settings && (
        <View className="tools-card">
          <View className="tools-row">
            <Text>拍摄前提醒时间</Text>
            <Picker
              mode="selector"
              range={["提前1小时", "提前3小时", "提前24小时"]}
              value={[60, 180, 1440].indexOf(settings.leadMinutes)}
              onChange={(event) =>
                void update({
                  leadMinutes: [60, 180, 1440][Number(event.detail.value)],
                })
              }
            >
              <Text>
                {
                  { 60: "提前1小时", 180: "提前3小时", 1440: "提前24小时" }[
                    settings.leadMinutes
                  ]
                }{" "}
                ›
              </Text>
            </Picker>
          </View>
        </View>
      )}
      {settings?.items.map((kind) => (
        <View className="tools-card" key={kind.id}>
          <View className="tools-row">
            <Text className="tools-title">{kind.title}</Text>
            <Switch
              checked={kind.enabled}
              disabled={Boolean(busy)}
              color="#4879f3"
              onChange={(event) =>
                void update({ kind: kind.id, enabled: event.detail.value })
              }
            />
          </View>
          <View className="tools-subtitle">{kind.description}</View>
          <View className="tools-row">
            <Text>
              {kind.templateId
                ? `可用订阅额度 ${kind.credits}`
                : "微信订阅模板待配置"}
            </Text>
            <Button
              size="mini"
              disabled={Boolean(busy) || !kind.templateId}
              loading={busy === kind.id}
              onClick={() => void subscribe(kind)}
            >
              订阅一次
            </Button>
          </View>
        </View>
      ))}
      <View className="tools-card">
        <View className="tools-row">
          <Text className="tools-title">最近提醒</Text>
          <Button size="mini" onClick={() => void load()}>
            刷新
          </Button>
        </View>
        {!history.length && (
          <View className="tools-subtitle">暂无提醒记录</View>
        )}
        {history.map((item) => (
          <View className="tools-history" key={item.id}>
            <Text>{item.title}</Text>
            <View>
              {states[item.state] || item.state} ·{" "}
              {new Date(item.createdAt * 1000).toLocaleString("zh-CN")}
            </View>
            {item.state === "failed" && (
              <View>微信返回码 {item.resultCode}</View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
