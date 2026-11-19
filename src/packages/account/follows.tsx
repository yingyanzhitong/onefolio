import {useEffect, useRef, useState} from "react";
import {Button, Image, Text, View} from "@tarojs/components";
import Taro, {usePullDownRefresh, useReachBottom, useRouter} from "@tarojs/taro";
import {imageUrl} from "../../domain/image-url";
import {session} from "../../services/api";
import {changeFollow, getFollowPage, type FollowKind, type FollowProfile} from "../../services/follows";
import {profileFailure} from "../../services/profile";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import "./follows.scss";

export default function Follows() {
  const {params} = useRouter();
  const [kind, setKind] = useState<FollowKind>(params.kind === "followers" ? "followers" : "following");
  const [items, setItems] = useState<FollowProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");
  const requestId = useRef(0), cursor = useRef(0), inFlight = useRef(false), cancelBusy = useRef(false);
  const loadedIdentity = useRef("");

  async function load(reset: boolean) {
    if (!reset && (inFlight.current || !cursor.current)) return;
    const token = session()?.token || "";
    const identity = JSON.stringify([token, kind]);
    if (loadedIdentity.current !== identity) {
      loadedIdentity.current = identity;
      cursor.current = 0;
      setItems([]);
    }
    const request = ++requestId.current;
    inFlight.current = true;
    setLoading(true);
    setError("");
    try {
      const page = await getFollowPage(kind, reset ? 0 : cursor.current);
      if (requestId.current !== request || token !== session()?.token) return;
      setItems(current => reset ? page.items : [...current, ...page.items]);
      cursor.current = page.nextBefore;
    } catch (failure) {
      if (requestId.current === request) setError((failure as Error).message || "列表加载失败，请重试");
    } finally {
      if (requestId.current === request) {inFlight.current = false; setLoading(false);}
    }
  }

  useRefreshOnShow(["follows", "visitor-blocks"], () => load(true), true, kind);
  useEffect(() => () => {requestId.current++;}, []);
  useReachBottom(() => void load(false));
  usePullDownRefresh(() => void load(true).finally(() => Taro.stopPullDownRefresh()));

  function select(tab: FollowKind) {
    if (tab === kind || cancelBusy.current) return;
    requestId.current++;
    cursor.current = 0;
    setItems([]);
    setLoading(true);
    setError("");
    setKind(tab);
  }

  function open(item: FollowProfile) {
    if (item.canVisit) void Taro.navigateTo({url: `/pages/portfolio/index?home=${encodeURIComponent(item.id)}`}).catch(profileFailure);
  }

  async function remove(item: FollowProfile) {
    if (cancelBusy.current) return;
    cancelBusy.current = true;
    const token = session()?.token;
    setRemoving(item.id);
    try {
      const answer = await Taro.showModal({title: "取消关注", content: `取消关注「${item.name}」？`, confirmText: "取消关注", cancelText: "保留"});
      if (!answer.confirm || token !== session()?.token) return;
      await changeFollow(item.id, false);
      if (token !== session()?.token) return;
      setItems(previous => previous.filter(profile => profile.id !== item.id));
      await load(true);
    } catch (failure) {profileFailure(failure);}
    finally {cancelBusy.current = false; setRemoving("");}
  }

  return <View className="follows-page">
    <View className="follows-tabs">
      <Button className={kind === "following" ? "active" : ""} onClick={() => select("following")}>关注</Button>
      <Button className={kind === "followers" ? "active" : ""} onClick={() => select("followers")}>粉丝</Button>
    </View>
    {items.length > 0 && <View className="follows-list">
      {items.map(item => <View className="follow-person" key={item.id}>
        <View className="follow-person-profile" onClick={() => open(item)}>
          <Image className="follow-avatar" mode="aspectFill" src={imageUrl(item.avatarUrl || "/static/reference/default-avatar.png", 120)} />
          <View className="follow-person-info">
            <View className="follow-name">{item.name}</View>
            {!item.canVisit && <View className="follow-unavailable">主页暂不可访问</View>}
          </View>
          {item.canVisit && <Image className="follow-arrow" src="/static/common/jump-icon.png" />}
        </View>
        {kind === "following" && <Button className="follow-remove" disabled={Boolean(removing)} loading={removing === item.id} onClick={() => void remove(item)}>取消关注</Button>}
      </View>)}
    </View>}
    {loading && <View className="follows-state">正在加载…</View>}
    {error && <View className="follows-state"><Text>{error}</Text><Button onClick={() => void load(true)}>重试</Button></View>}
    {!loading && !error && items.length === 0 && <View className="follows-state">{kind === "following" ? "还没有关注任何人" : "还没有粉丝"}</View>}
  </View>;
}
