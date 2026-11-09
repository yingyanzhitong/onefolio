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
    [done, setDone] = useState(false),
    [expired, setExpired] = useState(false);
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
      return;
    }
    try {
      const current = await scanDesktopLogin(id);
      if (!alive.current) return;
      setTicket(current);
      if (["approved", "claimed"].includes(current.status)) {
        setDone(true);
        setMessage("此登录请求已确认，请查看电脑端");
      } else setMessage("请确认是否使用当前微信账号登录电脑端");
      const name = await desktopLoginAccount().catch(() => "");
      if (alive.current) setAccountName(name);
    } catch (error) {
      if (alive.current)
        setMessage(error instanceof Error ? error.message : "读取登录请求失败");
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
        setDone(true);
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
  const usable = ticket && !done && !expired;
  return (
    <View className="desktop-login-page">
      <View className="desktop-login-icon">电脑登录</View>
      <View className="desktop-login-title">
        {done ? "操作已完成" : "登录片刻留光电脑端"}
      </View>
      <View className="desktop-login-message" role="status">
        {expired && !done ? "二维码已过期，请在电脑上刷新后重新扫码" : message}
      </View>
      {usable && (
        <>
          {accountName && (
            <View className="desktop-login-account">
              当前账号<Text>{accountName}</Text>
            </View>
          )}
          <View className="desktop-login-warning">
            仅确认你本人正在操作的电脑登录请求。
          </View>
          <View className="desktop-login-agreement">
            <Agreement
              accepted={accepted}
              tips={false}
              onChange={setAccepted}
            />
          </View>
          <Button
            className="desktop-login-confirm"
            loading={busy}
            disabled={busy || !accepted}
            onClick={() => void decide(true)}
          >
            {accountName ? "确认登录电脑端" : "微信授权并确认登录"}
          </Button>
          <Button
            className="desktop-login-cancel"
            disabled={busy}
            onClick={() => void decide(false)}
          >
            取消登录
          </Button>
        </>
      )}
      {(done || expired || !ticket) && (
        <Button
          className="desktop-login-cancel"
          onClick={() => void Taro.reLaunch({ url: "/pages/home/index" })}
        >
          返回小程序
        </Button>
      )}
    </View>
  );
}
