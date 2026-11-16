import {useEffect, useRef} from "react";
import {useDidShow} from "@tarojs/taro";
import {dataRevision, session} from "./api";

// 页面栈返回复用数据，业务写入、账号切换或超过校验间隔时重新加载。
export function useRefreshOnShow(resources: string[], refresh: () => Promise<unknown> | void, enabled = true, key = "") {
  const latest = useRef(refresh);
  latest.current = refresh;
  const mounted = useRef(true);
  const state = useRef({stamp: "", startedAt: 0, pending: false});
  const resourceKey = resources.join(",");
  function check() {
    if (!enabled) return;
    const stamp = JSON.stringify([session()?.token || "", resourceKey, dataRevision(...resources), key]);
    if (state.current.stamp === stamp && (state.current.pending || Date.now() - state.current.startedAt < 60000)) return;
    const current = {stamp, startedAt: Date.now(), pending: true};
    state.current = current;
    void Promise.resolve().then(() => {
      if (mounted.current && state.current === current) return latest.current();
    }).catch(() => {
      if (state.current === current) current.startedAt = 0;
    }).finally(() => {current.pending = false;});
  }
  useDidShow(check);
  useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);
  useEffect(check, [enabled, resourceKey, key]);
}
