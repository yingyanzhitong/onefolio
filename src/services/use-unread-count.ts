import {useEffect, useRef, useState} from "react";
import {useDidHide, useDidShow} from "@tarojs/taro";
import {session} from "./api";
import {refreshNotifications, subscribeNotifications, unreadCount} from "./notifications";

export function useUnreadCount(enabled = true) {
  const [snapshot, setSnapshot] = useState(() => ({token: session()?.token || "", count: unreadCount()}));
  const visible = useRef(true), mounted = useRef(true);
  useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);
  const timer = useRef<ReturnType<typeof setInterval>>();
  const token = session()?.token || "";
  function stop() {clearInterval(timer.current); timer.current = undefined;}
  function sync() {
    if (mounted.current) setSnapshot({token: session()?.token || "", count: unreadCount()});
  }
  function start() {
    stop();
    sync();
    if (!visible.current || !session() || !enabled) return;
    const refresh = () => {
      if (!session()) {stop(); sync(); return;}
      void refreshNotifications().catch(sync);
    };
    refresh();
    timer.current = setInterval(refresh, 30000);
  }
  useEffect(() => {
    const unsubscribe = subscribeNotifications(sync);
    start();
    return () => {stop(); unsubscribe();};
  }, [token, enabled]);
  useDidShow(() => {visible.current = true; start();});
  useDidHide(() => {visible.current = false; stop();});
  return enabled && token && snapshot.token === token ? snapshot.count : 0;
}
