import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import {useEffect, useRef, useState} from "react";
import Taro, {usePullDownRefresh, useRouter} from "@tarojs/taro";
import type {HomePage} from "../../types/home";
import {getHome} from "../../services/home";
import {session} from "../../services/api";
import {visitorHomeId} from "../../domain/visitor-route";
import WorkPortfolio from "../../pages/works/WorkPortfolio";
import PageState from "../../components/PageState";
import "./list.scss";

export default function StandaloneWorkList() {
  const {params} = useRouter();
  const [home, setHome] = useState<HomePage | null>(null), [error, setError] = useState("");
  const request = useRef(0);
  async function load() {
    const current = ++request.current;
    const token = session()?.token;
    setError("");
    try {const value = await getHome(visitorHomeId(params)); if (current === request.current && token === session()?.token) setHome(value);}
    catch (failure) {if (current === request.current) {setHome(null); setError((failure as Error).message);}}
  }
  useRefreshOnShow(["works", "categories", "home", "work-display"], load, true, params.home || params.homeId || "");
  usePullDownRefresh(async () => {await load(); await Taro.stopPullDownRefresh();});
  useEffect(() => () => {request.current++;}, []);
  return home ? <WorkPortfolio home={home} initialCategory={params.category || params.tabId || ""} templateId={home.templateId} standalone /> : <PageState error={error} retry={() => void load()} />;
}
