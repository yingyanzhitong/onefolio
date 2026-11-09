import Taro, {useRouter} from "@tarojs/taro";
import { useEffect, useState } from "react";
import { demoHome } from "../data/demo";
import type { HomePage, TemplateId } from "../types/home";

import { API_BASE_URL, api, getAccount, session } from "./api";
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
): Promise<HomePage> {
  if (!API_BASE_URL) return demoHome;
  if (ownerPreview && session()?.homeId === id) return (await getAccount()).home;
  const data = await api<HomePage>(
    `/v1/public/homes/${encodeURIComponent(id)}`,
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
  return data;
}
export function useHome(id?: string, ownerPreview = false) {
  const {params} = useRouter();
  const preview = ownerPreview || params.ownerPreview === "1";
  const [home, setHome] = useState<HomePage | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    setHome(null);
    getHome(id, preview)
      .then((data) => {
        if (active) setHome(data);
      })
      .catch((e: Error) => {
        if (active) setError(e.message || "暂时无法连接");
      });
    return () => {
      active = false;
    };
  }, [id, preview, attempt]);
  return { home, error, retry: () => setAttempt((value) => value + 1) };
}
