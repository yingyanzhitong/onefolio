import {useRef, useState} from "react";
import {Button, View} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {api, session} from "../services/api";
import {profileFailure} from "../services/profile";
import type {Work} from "../types/home";

type WorkChange = "pin" | "delete";

export function workShare(homeId: string, work: Work) {
  return {
    title: work.name,
    imageUrl: work.accessPasswordEnabled ? undefined : work.cover,
    path: `/packages/works/detail?home=${encodeURIComponent(homeId)}&id=${encodeURIComponent(work.id)}&isShare=1`,
  };
}

export function useWorkActions(homeId: string | undefined, published: boolean | undefined, refresh: () => void) {
  const busy = useRef(false);
  const [sharing, setSharing] = useState(false);

  async function prepareShare(work?: Work) {
    const active = session();
    if (!active || active.homeId !== homeId || busy.current) return;
    if (work?.published !== false && published) return;
    busy.current = true;
    setSharing(true);
    try {
      if (work?.published === false) {
        await Taro.showModal({title: "作品未公开", content: "请先在作品设置中开启公开后再分享", showCancel: false});
        return;
      }
      const {confirm} = await Taro.showModal({title: "公开主页", content: "主页尚未公开，是否公开后分享？"});
      if (!confirm || session()?.token !== active.token) return;
      await api("/v1/me/home", "PATCH", {published: true});
      if (session()?.token !== active.token) return;
      refresh();
      void Taro.showToast({title: "已公开，请再次点击分享", icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setSharing(false);}
  }

  async function change(work: Work, operation: WorkChange) {
    const active = session();
    if (!active || active.homeId !== homeId || busy.current) return;
    busy.current = true;
    try {
      if (operation === "delete") {
        const {confirm} = await Taro.showModal({title: "删除作品", content: "删除后，作品将无法恢复，是否确认删除？", confirmText: "确定"});
        if (!confirm || session()?.token !== active.token) return;
      }
      const path = `/v1/me/works/${encodeURIComponent(work.id)}`;
      if (operation === "delete") await api(path, "DELETE");
      else await api(path, "PATCH", {pinned: !work.pinned});
      if (session()?.token !== active.token) return;
      if (operation === "pin") void Taro.showToast({title: work.pinned ? "已取消置顶" : "已置顶", icon: "none"});
      refresh();
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false;}
  }
  return {sharing, prepareShare, change};
}

export default function WorkActions({work, published, sharing, prepareShare, change, onEdit}: {
  work: Work;
  published?: boolean;
  sharing: boolean;
  prepareShare: (work: Work) => void;
  change: (work: Work, operation: WorkChange) => void;
  onEdit: () => void;
}) {
  const canShare = published && work.published !== false;
  return <>
    <Button className="do-item" openType={canShare ? "share" : undefined} disabled={sharing} data-id={work.id}
      onClick={canShare ? undefined : () => prepareShare(work)}>分享作品</Button>
    <View className="do-item" onClick={onEdit}>编辑作品</View>
    <View className="do-item" onClick={() => change(work, "pin")}>{work.pinned ? "取消置顶" : "置顶作品"}</View>
    <View className="do-item" onClick={() => change(work, "delete")}>删除作品</View>
  </>;
}
