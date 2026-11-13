import Taro, {useDidShow, useRouter} from "@tarojs/taro";
import { useEffect, useRef, useState } from "react";
import { demoHome } from "../data/demo";
import type { HomePage, TemplateId, Work } from "../types/home";

import { API_BASE_URL, api, ApiRequestError, dataRevision, getAccount, session } from "./api";
export { API_BASE_URL } from "./api";
export function isTemplateId(id: number): id is TemplateId {
  return Number.isInteger(id) && id >= 1 && id <= 10;
}
export function readTemplate(): TemplateId {
  const id = Number(Taro.getStorageSync("yingji.templateId"));
  return isTemplateId(id) ? id : demoHome.templateId;
}
export function saveTemplate(id: TemplateId) {
  Taro.setStorageSync("yingji.templateId", id);
}
export async function getHome(
  id = session()?.homeId || "demo",
  ownerPreview = false,
  workId?: string,
  force = false,
): Promise<HomePage> {
  if (!API_BASE_URL) return demoHome;
  if (ownerPreview && session()?.homeId === id) {
    const [account, settings] = await Promise.all([getAccount(force), api<{isPublic?: number;onlineBooking?:number}>("/v1/me/schedules/settings")]);
    return {...account.home, scheduleVisible: settings.isPublic === 1, bookingEnabled: settings.onlineBooking === 1 && ["advanced","professional","team"].includes(account.plan) && ![0,5].includes(account.home.memberStatus??({basic:1,advanced:2,professional:3,team:4}[account.plan]||0))};
  }
  const data = await api<HomePage>(
    `/v1/public/homes/${encodeURIComponent(id)}?view=cards`,
    "GET",
    undefined,
    false,
  );
  if (
    !data ||
    !Array.isArray(data.covers) ||
    !Array.isArray(data.works) ||
    !Array.isArray(data.categories) ||
    !Array.isArray(data.services) ||
    !isTemplateId(data.templateId)
  ) {
    throw new Error("主页数据格式不正确或暂时无法访问");
  }
  if(workId) {
    const entry=await api<{work:Work}>(`/v1/public/homes/${encodeURIComponent(id)}/works/${encodeURIComponent(workId)}`,"GET",undefined,false);
    data.works=[entry.work];
  }
  return data;
}
export function useHome(id?: string, ownerPreview = false, workId?:string) {
  const {params} = useRouter();
  const preview = ownerPreview || params.ownerPreview === "1";
  const [home, setHome] = useState<HomePage | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const lastToken = useRef(session()?.token);
  const revision = () => dataRevision("home", "covers", "works", "categories", "navigation", "services", "introduction", "work-display", "work-settings", "schedules/settings");
  const lastRevision = useRef(revision());
  useDidShow(() => {
    const token = session()?.token;
    if (lastToken.current !== token || lastRevision.current !== revision()) {
      lastToken.current = token; lastRevision.current = revision(); setAttempt(value => value + 1);
    }
  });
  useEffect(() => {
    let active = true;
    setError("");
    setHome(null);
    getHome(id, preview,workId, attempt > 0)
      .then((data) => {
        if (active) setHome(data);
      })
      .catch((e: Error) => {
        if (!active) return;
        setError(e.message || "暂时无法连接");
        if (e instanceof ApiRequestError && e.errorCode === "VISITOR_LOGIN_REQUIRED") {
          void Taro.showModal({title: "访客授权登录", content: "该主页已开启访客授权登录，登录后可继续浏览。", confirmText: "去登录"})
            .then(answer => {if (active && answer.confirm) return Taro.navigateTo({url: "/packages/visitor/login"});})
            .catch(() => {});
        }
      });
    return () => {
      active = false;
    };
  }, [id, preview, workId, attempt]);
  return { home, error, retry: () => setAttempt((value) => value + 1) };
}

interface WorkPage {items:Work[];nextCursor:string;version:number;}
export function useWorkPages(home:HomePage | null,category="",query="") {
  const [page,setPage]=useState<WorkPage | null>(null),[error,setError]=useState("");
  const [attempt,setAttempt]=useState(0),busy=useRef(false),generation=useRef(0);
  const remote=!!API_BASE_URL && !!home?.worksPaged;
  useEffect(()=>{
    const current=++generation.current;
    setPage(null);setError("");busy.current=false;
    if(!remote || !home)return;
    busy.current=true;
    void request("").then(result=>{if(current===generation.current)setPage(result);})
      .catch(failure=>{if(current===generation.current)setError(failure.message || "作品加载失败");})
      .finally(()=>{if(current===generation.current)busy.current=false;});
    return ()=>{generation.current++;};
  },[home?.id,home?.worksPaged,category,query,home?.workCollectionId,attempt]);
  function request(cursor:string) {
    return api<WorkPage>(`/v1/public/homes/${encodeURIComponent(home!.id)}/works?limit=30&category=${encodeURIComponent(category)}&query=${encodeURIComponent(query)}&collection=${encodeURIComponent(home!.workCollectionId || "")}${cursor?'&cursor='+encodeURIComponent(cursor):''}`,"GET",undefined,false);
  }
  async function more() {
    if(!remote || !page?.nextCursor || busy.current)return;
    const current=generation.current;busy.current=true;setError("");
    try {
      const next=await request(page.nextCursor);
      if(current===generation.current)setPage(previous=>previous?{...next,items:[...previous.items,...next.items]}:next);
    } catch(failure) {
      if(current===generation.current) {
        if(failure instanceof ApiRequestError && failure.errorCode==='PAGE_CHANGED')setAttempt(value=>value+1);
        else setError((failure as Error).message || "作品加载失败");
      }
    } finally {if(current===generation.current)busy.current=false;}
  }
  return {remote,items:page?.items || [],hasMore:!!page?.nextCursor,loading:remote && !page && !error,error,more,retry:()=>setAttempt(value=>value+1)};
}
