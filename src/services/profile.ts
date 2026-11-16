import Taro, { useDidShow } from "@tarojs/taro";
import { useEffect, useRef, useState } from "react";
import type { HomePage } from "../types/home";
import {recordRuntimeError} from "./diagnostics";
import { api, cachedAccount, getAccount, session, uploadProfileImage, type Account } from "./api";

export type ProfilePatch = Partial<Pick<HomePage, "name" | "synopsis" | "phone" | "wechat" | "address" | "district" | "latitude" | "longitude" | "finderUserName">> & {logoMediaId?: string; qrCodeMediaId?: string | null; redbookQrMediaId?: string | null; douyinQrMediaId?: string | null};
export const updateProfile = (patch: ProfilePatch) => api<{home: HomePage; version: number}>("/v1/me/home", "PATCH", patch);

export function useAccount() {
  const [account, setAccount] = useState<Account | null>(cachedAccount);
  const [error, setError] = useState("");
  const request = useRef(0);
  function refresh(force = false) {
    const current = ++request.current;
    const token = session()?.token;
    setAccount(previous => cachedAccount() || (token && previous?.home.id === session()?.homeId ? previous : null));
    setError("");
    void getAccount(force).then(value => {
      if (request.current === current && token === session()?.token) {refreshBrandDraft(value.home); setAccount(value);}
    }).catch((failure: Error) => {
      if (request.current === current) {setAccount(null); setError(failure.message);}
    });
  }
  useDidShow(() => refresh());
  useEffect(() => () => {request.current++;}, []);
  return {account, error, retry: () => refresh(true)};
}

interface BrandDraft {
  homeId: string;
  baseSynopsis: string;
  baseWechat: string;
  synopsis: string;
  wechat: string;
  qrCode: string;
  redbookQr: string;
  douyinQr: string;
  finderUserName: string;
  qrCodeMediaId?: string | null;
}
let brandDraft: BrandDraft | null = null;
function refreshBrandDraft(home: HomePage) {
  if (!brandDraft || brandDraft.homeId !== home.id) return;
  const draft = brandDraft;
  brandDraft = {...draft, baseWechat: home.wechat, baseSynopsis: home.synopsis,
    wechat: draft.wechat === draft.baseWechat ? home.wechat : draft.wechat,
    synopsis: draft.synopsis === draft.baseSynopsis ? home.synopsis : draft.synopsis,
    qrCode: draft.qrCodeMediaId === undefined ? home.qrCode : draft.qrCode,
    redbookQr: home.redbookQr || "", douyinQr: home.douyinQr || "", finderUserName: home.finderUserName || ""};
}
export function beginBrandDraft(home: HomePage) {
  brandDraft = {homeId: home.id, baseSynopsis: home.synopsis, baseWechat: home.wechat, synopsis: home.synopsis, wechat: home.wechat, qrCode: home.qrCode,
    redbookQr: home.redbookQr || "", douyinQr: home.douyinQr || "", finderUserName: home.finderUserName || ""};
  return brandDraft;
}
export function readBrandDraft(home: HomePage) {
  return brandDraft?.homeId === home.id ? brandDraft : beginBrandDraft(home);
}
export function changeBrandDraft(home: HomePage, patch: Partial<Omit<BrandDraft, "homeId">>) {
  brandDraft = {...readBrandDraft(home), ...patch};
}
export function brandDraftPatch(home: HomePage): ProfilePatch {
  const draft = readBrandDraft(home), patch: ProfilePatch = {};
  if (draft.wechat !== draft.baseWechat && draft.wechat !== home.wechat) patch.wechat = draft.wechat;
  if (draft.synopsis !== draft.baseSynopsis && draft.synopsis !== home.synopsis) patch.synopsis = draft.synopsis;
  if (draft.qrCodeMediaId !== undefined) patch.qrCodeMediaId = draft.qrCodeMediaId;
  return patch;
}
export async function chooseProfileImage() {
  const selection = await Taro.chooseImage({count: 1, sizeType: ["compressed"], sourceType: ["album"]});
  const path = selection.tempFilePaths[0];
  if (!path) throw new Error("未读取到所选图片，请重新选择");
  const info = await Taro.getFileInfo({filePath: path});
  if (!("size" in info)) throw new Error("图片读取失败，请重新选择");
  const extension = path.split(".").pop()?.toLowerCase();
  const mime = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
  return {path, size: info.size, mime};
}
export async function pickProfileImage() {return uploadProfileImage(await chooseProfileImage());}
export function profileFailure(failure: unknown) {
  const value = failure as {message?: string; errMsg?: string};
  const message = value.message || value.errMsg || "保存失败，请重试";
  if (!/^chooseImage:fail cancel$/.test(message)) {
    recordRuntimeError(message);
    void Taro.showToast({title: message, icon: "none"});
  }
}
