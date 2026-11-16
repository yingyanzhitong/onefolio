import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect, useRef, useState} from "react";
import {Button, Image, View} from "@tarojs/components";
import Taro, {useDidShow} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {imageUrl} from "../../domain/image-url";
import {session} from "../../services/api";
import {getVisitorBlocks, unblockVisitor, type BlockedVisitor} from "../../services/visitors";
import {profileFailure} from "../../services/profile";
import "./settings.scss";

export default function VisitorBlacklist() {
  const [items, setItems] = useState<BlockedVisitor[] | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");
  const sequence = useRef(0), identity = useRef(""), busy = useRef(false);
  async function load() {
    const request = ++sequence.current, token = session()?.token || "";
    if (identity.current !== token) {identity.current = token; setItems(null);}
    setError("");
    try {
      const value = await getVisitorBlocks();
      if (request === sequence.current && token === session()?.token) setItems(value.items);
    } catch (failure) {if (request === sequence.current) setError((failure as Error).message);}
  }
  useRefreshOnShow(["visitor-blocks"], load, true, "");
  useEffect(() => () => {sequence.current++;}, []);
  async function remove(item: BlockedVisitor) {
    if (busy.current) return;
    busy.current = true;
    const token = session()?.token;
    try {
      const answer = await Taro.showModal({title: "移出黑名单", content: "移出后，该访客可重新访问你的主页。", confirmText: "移出"});
      if (!answer.confirm || token !== session()?.token) return;
      setRemoving(item.id);
      const request = ++sequence.current;
      await unblockVisitor(item.id);
      if (request !== sequence.current || token !== session()?.token) return;
      setItems(previous => previous?.filter(row => row.id !== item.id) || []);
      setError("");
      void Taro.showToast({title: "已移出黑名单", icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setRemoving("");}
  }
  if (!items || error) return <PageState error={error} retry={() => void load()} />;
  return <View className="visitor-blacklist">
    <View className="blacklist-note">黑名单中的访客登录该账号时将无法访问你的主页。可在浏览量页面长按已登录访客的记录加入黑名单。</View>
    {items.length === 0 && <View className="blacklist-empty">暂无黑名单访客</View>}
    {items.map(item => <View className="blacklist-item" key={item.id}>
      <Image className="blacklist-avatar" mode="aspectFill" src={imageUrl(item.avatarUrl || "/static/reference/default-avatar.png", 200)} />
      <View className="blacklist-name">{item.name}</View>
      <Button className="blacklist-remove" disabled={Boolean(removing)} loading={removing === item.id} onClick={() => void remove(item)}>移出黑名单</Button>
    </View>)}
  </View>;
}
