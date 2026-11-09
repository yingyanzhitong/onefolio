import { useEffect, useRef, useState } from "react";
import Taro, { useDidShow } from "@tarojs/taro";
import { api, loginWithWechat, session } from "./api";
import type { ServicePackage, Work } from "../types/home";

export type LikeKind = "work" | "service";
export type LikedItem = (Work | ServicePackage) & {liked: boolean};
export interface LikesList {homeId: string; kind: LikeKind; items: LikedItem[]; total: number}
const endpoint = (homeId: string) => `/v1/me/likes/${encodeURIComponent(homeId)}`;
export const getLikes = (homeId: string, kind: LikeKind, page = 1, share = "") => api<LikesList>(
  `${share ? `/v1/public/homes/${encodeURIComponent(homeId)}/likes/${encodeURIComponent(share)}` : endpoint(homeId)}?kind=${kind}&page=${page}`,
  "GET", undefined, !share,
);
export const prepareLikesShare = (homeId: string) => api<{shareKey: string}>(`${endpoint(homeId)}/share`, "POST", {});
export const getLikeStates = (homeId: string) => api<{works: string[]; services: string[]}>(`${endpoint(homeId)}/states`);
export async function changeLike(homeId: string, kind: LikeKind, id: string, liked: boolean) {
  if (!session()) await loginWithWechat();
  return api<{liked: boolean}>(`${endpoint(homeId)}/${kind}/${encodeURIComponent(id)}`, "PATCH", {liked});
}

export function useResourceLikes(homeId: string) {
  const [works, setWorks] = useState<string[]>([]);
  const generation = useRef(0), busy = useRef(new Set<string>());
  function refresh() {
    const current = ++generation.current, token = session()?.token;
    setWorks([]);
    if (token) void getLikeStates(homeId).then(value => {
      if (current === generation.current && token === session()?.token) setWorks(value.works);
    }).catch(error => {if (current === generation.current) void Taro.showToast({title: (error as Error).message, icon: "none"});});
  }
  useDidShow(refresh);
  useEffect(() => {refresh(); return () => {generation.current++;};}, [homeId]);
  async function toggle(id: string) {
    if (busy.current.has(id)) return;
    busy.current.add(id);
    const token = session()?.token;
    try {
      const result = await changeLike(homeId, "work", id, !works.includes(id));
      if (token && token !== session()?.token) return;
      setWorks(previous => result.liked ? [...new Set([...previous, id])] : previous.filter(value => value !== id));
    } catch (error) {void Taro.showToast({title: (error as Error).message || "操作失败", icon: "none"});}
    finally {busy.current.delete(id);}
  }
  return {works, toggle};
}
