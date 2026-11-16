import { useEffect, useRef, useState } from "react";
import { Button, Text, View } from "@tarojs/components";
import Taro, { useLoad } from "@tarojs/taro";
import Agreement from "../../packages/account/Agreement";
import {
  confirmDesktopLogin,
  denyDesktopLogin,
  desktopLoginAccount,
  scanDesktopLogin,
  type DesktopLoginTicket,
} from "../../services/desktop-login";
import { profileFailure } from "../../services/profile";
import "./index.scss";

export default function DesktopLogin() {
  const [ticket, setTicket] = useState<DesktopLoginTicket>(),
    [message, setMessage] = useState("正在读取电脑登录请求…");
  const [accountName, setAccountName] = useState(""),
    [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState<"approved" | "cancelled" | null>(null),
    [loading, setLoading] = useState(true),
    [expired, setExpired] = useState(false);
  const done = result !== null;
  const alive = useRef(true),
    pending = useRef(false);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  useEffect(() => {
    if (!ticket || done) return;
    const timer = setInterval(() => {
      if (Date.now() / 1000 >= ticket.expiresAt) setExpired(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [ticket, done]);
  useLoad(async (options) => {
    let id = "";
    try {
      id = decodeURIComponent(options.scene || options.id || "");
    } catch {}
    if (!/^[a-f0-9]{32}$/.test(id)) {
      setMessage("登录码无效，请重新扫描电脑端二维码");
      setLoading(false);
      return;
    }
    try {
      const current = await scanDesktopLogin(id);
      if (!alive.current) return;
      setTicket(current);
      setLoading(false);
      setExpired(Date.now() / 1000 >= current.expiresAt);
      if (["approved", "claimed"].includes(current.status)) {
        setResult("approved");
        setMessage("此登录请求已确认，请查看电脑端");
      } else if (["denied", "cancelled"].includes(current.status)) {
        setResult("cancelled");
        setMessage("此次登录已取消，电脑端不会登录你的账号");
      } else setMessage("确认后，你可以在电脑端继续使用片刻留光");
      const name = await desktopLoginAccount().catch(() => "");
      if (alive.current) setAccountName(name);
    } catch (error) {
      if (alive.current)
        setMessage(error instanceof Error ? error.message : "读取登录请求失败");
    } finally {
      if (alive.current) setLoading(false);
    }
  });
  async function decide(approve: boolean) {
    if (!ticket || pending.current || done) return;
    if (Date.now() / 1000 >= ticket.expiresAt) {
      setExpired(true);
      return;
    }
    if (approve && !accepted) return;
    pending.current = true;
    setBusy(true);
    try {
      if (approve) await confirmDesktopLogin(ticket.id);
      else await denyDesktopLogin(ticket.id);
      if (alive.current) {
        setResult(approve ? "approved" : "cancelled");
        setMessage(
          approve ? "已确认电脑登录，请返回电脑继续使用" : "已取消此次电脑登录",
        );
      }
    } catch (error) {
      if (alive.current) profileFailure(error);
    } finally {
      pending.current = false;
      if (alive.current) setBusy(false);
    }
  }
  const usable = ticket && !done && !expired && !loading;
  let title = "登录电脑端", state = "pending";
  if (result) {
    title = result === "approved" ? "已登录电脑端" : "已取消登录";
    state = result;
  } else if (expired) {
    title = "二维码已过期";
    state = "unavailable";
  } else if (loading) title = "正在读取登录请求";
  else if (!ticket) {
    title = "无法确认登录";
    state = "unavailable";
  }
  return (
    <View className={`desktop-login-page desktop-login-${state}`}>
      <View className="desktop-login-content">
        <View className="desktop-login-icon" aria-hidden>
          <View className="desktop-login-screen" />
          <View className="desktop-login-stand" />
          <View className="desktop-login-base" />
          {state !== "pending" && <View className="desktop-login-status"><View className="desktop-login-status-mark" /></View>}
        </View>
        <View className="desktop-login-title">{title}</View>
        <View className="desktop-login-message" role="status">
          {expired && !done ? "请在电脑端刷新二维码，然后重新扫码" : message}
        </View>
        {accountName && <View className="desktop-login-account">当前账号 · <Text>{accountName}</Text></View>}
      </View>
      <View className="desktop-login-actions">
        {usable && (
          <>
            <View className="desktop-login-warning">仅确认你本人正在操作的电脑登录请求</View>
            <View className="desktop-login-agreement">
              <Agreement accepted={accepted} tips={false} onChange={setAccepted} />
            </View>
            <Button className="desktop-login-confirm" loading={busy} disabled={busy || !accepted} onClick={() => void decide(true)}>
              {accountName ? "确认登录电脑端" : "微信授权并确认登录"}
            </Button>
            <Button className="desktop-login-cancel" disabled={busy} onClick={() => void decide(false)}>取消登录</Button>
          </>
        )}
        {(done || expired || (!loading && !ticket)) && (
          <Button className="desktop-login-confirm" onClick={() => void Taro.reLaunch({url: "/pages/home/index"}).catch(profileFailure)}>返回工作台</Button>
        )}
      </View>
    </View>
  );
}
