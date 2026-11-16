import { useEffect, useRef, useState } from "react";
import { Button, Input, Text, View } from "@tarojs/components";
import Taro, { useReachBottom } from "@tarojs/taro";
import { api, session } from "../../services/api";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import { type Project, statusNames } from "./model";
import "./selection.scss";
export default function Selections() {
  const [items, setItems] = useState<Project[]>([]),
    [keyword, setKeyword] = useState(""),
    [page, setPage] = useState(0),
    [more, setMore] = useState(true),
    [error, setError] = useState("");
  const busy = useRef(false);
  const sequence = useRef(0), owner = useRef(session()?.token);
  async function load(reset = false) {
    const token = session()?.token;
    if (owner.current !== token) {owner.current = token; sequence.current++; busy.current = false; setItems([]);}
    if (!reset && (busy.current || !more)) return;
    const request = ++sequence.current;
    busy.current = true;
    setError("");
    try {
      const next = reset ? 1 : page + 1;
      const result = await api<{ items: Project[]; total: number }>(
        `/v1/me/selections?page=${next}&keyword=${encodeURIComponent(keyword)}`,
      );
      if (request !== sequence.current || token !== session()?.token) return;
      setItems((previous) =>
        reset ? result.items : [...previous, ...result.items],
      );
      setPage(next);
      setMore(next * 20 < result.total);
    } catch (failure) {
      if (request === sequence.current) setError((failure as Error).message);
    } finally {
      if (request === sequence.current) busy.current = false;
    }
  }
  useRefreshOnShow(["selections"], () => load(true));
  useEffect(() => () => {sequence.current++;}, []);
  useReachBottom(() => {
    void load();
  });
  return (
    <View className="selection-page">
      <View className="selection-heading">在线选片</View>
      <View className="selection-muted">
        电脑上传底片 → 分享给客户 → 提交选片 → 精修交付
      </View>
      <View className="selection-search">
        <Input
          placeholder="搜索项目名称或编号"
          value={keyword}
          onInput={(event) => setKeyword(event.detail.value)}
          onConfirm={() => void load(true)}
        />
        <Button size="mini" onClick={() => void load(true)}>
          搜索
        </Button>
      </View>
      <Button
        className="selection-primary"
        onClick={() =>
          void Taro.navigateTo({ url: "/packages/selection/edit" })
        }
      >
        新建选片项目
      </Button>
      {items.map((item) => (
        <View
          className="selection-card"
          key={item.id}
          onClick={() =>
            void Taro.navigateTo({
              url: `/packages/selection/detail?id=${encodeURIComponent(item.id)}`,
            })
          }
        >
          <View className="selection-row">
            <Text className="selection-title">{item.name}</Text>
            <Text className="selection-status">{statusNames[item.status]}</Text>
          </View>
          <View className="selection-muted">
            底片 {item.originalTotal} · 已选 {item.selectedTotal} · 精修{" "}
            {item.retouchedTotal}
          </View>
          <View className="selection-muted">项目 #{item.id}　查看项目 ›</View>
        </View>
      ))}
      {error && (
        <View className="selection-card">
          <Text>{error}</Text>
          <Button onClick={() => void load(true)}>重试</Button>
        </View>
      )}
      {!items.length && !error && (
        <View className="selection-card">
          暂无选片项目。新建后可在电脑端批量上传照片。
        </View>
      )}
      <View className="selection-muted">
        {more ? "上拉加载更多" : "已显示全部项目"}
      </View>
      <Button
        onClick={() => void Taro.navigateTo({ url: "/packages/tools/desktop" })}
      >
        电脑端下载与使用
      </Button>
    </View>
  );
}
