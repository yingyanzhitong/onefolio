import {createContext, useRef, useState} from "react";
import Taro, {useDidShow} from "@tarojs/taro";
import {API_BASE_URL, session, type Session} from "../../services/api";
import {changeFollow, getFollowState} from "../../services/follows";
import {profileFailure} from "../../services/profile";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";

interface FollowAction {following: boolean; busy: boolean; toggle: () => void}
const personalHome = (value: Session | null) => value?.actorHomeId || value?.homeId;
export const PortfolioFollowContext = createContext<FollowAction | null>(null);

export function usePortfolioFollow(homeId: string | undefined, preview: boolean): FollowAction | null {
  const [identity, setIdentity] = useState(session);
  const [state, setState] = useState<{homeId: string; token: string; following: boolean} | null>(null);
  const [busy, setBusy] = useState(false);
  const pendingLogin = useRef("");
  const changing = useRef(false);
  const revision = useRef(0);
  const enabled = Boolean(API_BASE_URL && homeId && homeId !== "demo" && homeId !== personalHome(identity) && !preview);
  const known = state?.homeId === homeId && state?.token === identity?.token ? state : null;

  useRefreshOnShow(["follows"], async () => {
    const token = session()?.token;
    if (!homeId || !token || changing.current) return;
    const request = ++revision.current;
    const result = await getFollowState(homeId);
    if (request === revision.current && token === session()?.token) setState({homeId, token, ...result});
  }, enabled && Boolean(identity), homeId);

  useDidShow(() => {
    const current = session();
    setIdentity(current);
    const target = pendingLogin.current;
    pendingLogin.current = "";
    if (target && current && target !== personalHome(current)) void toggle(target, current.token, false);
  });

  async function toggle(target: string, token: string, current?: boolean) {
    if (changing.current) return;
    changing.current = true;
    setBusy(true);
    revision.current++;
    try {
      const following = current ?? (await getFollowState(target)).following;
      if (following) {
        const answer = await Taro.showModal({title: "取消关注", content: "取消关注后将停止接收对方的新作品通知。", confirmText: "取消关注", cancelText: "保留"});
        if (!answer.confirm) return;
      }
      if (token !== session()?.token) return;
      const result = await changeFollow(target, !following);
      if (token !== session()?.token) return;
      setState({homeId: target, token, ...result});
      void Taro.showToast({title: result.following ? "已关注，新作将在通知中提醒" : "已取消关注", icon: "none"});
    } catch (failure) {profileFailure(failure);}
    finally {changing.current = false; setBusy(false);}
  }

  function onTap() {
    if (!homeId || pendingLogin.current) return;
    const current = session();
    if (current) {
      if (homeId !== personalHome(current)) void toggle(homeId, current.token, known?.following);
      return;
    }
    pendingLogin.current = homeId;
    void Taro.navigateTo({url: "/packages/visitor/login?intent=follow"}).catch(failure => {
      pendingLogin.current = "";
      profileFailure(failure);
    });
  }
  return enabled ? {following: known?.following || false, busy, toggle: onTap} : null;
}
