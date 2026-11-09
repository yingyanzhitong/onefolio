import type { HomePage } from "../types/home";
import { api } from "./api";
import { existingCover, type CoverImage, type CoverReference } from "./covers";

export interface IntroductionDraft {
  homeId: string;
  title: string;
  subtitle: string;
  cover: CoverImage | null;
  synopsis: string;
  textAlign: "left" | "center" | "right";
  images: CoverImage[];
}
let draft: IntroductionDraft | null = null;
export function beginIntroduction(home: HomePage) {
  const value = home.brandIntroduction;
  draft = {homeId: home.id, title: value?.title || "品牌介绍", subtitle: value?.subtitle || "Brand Introduction",
    cover: value?.cover ? existingCover(value.cover) : null, synopsis: value?.synopsis || "", textAlign: value?.textAlign || "left",
    images: (value?.images || []).map(existingCover)};
  return draft;
}
export function readIntroduction(home: HomePage) {return draft?.homeId === home.id ? draft : beginIntroduction(home);}
export function changeIntroduction(home: HomePage, change: Partial<Omit<IntroductionDraft, "homeId">>) {
  draft = {...readIntroduction(home), ...change}; return draft;
}
export function saveIntroduction(value: IntroductionDraft, includeContent = false) {
  return api<{home: HomePage; version: number}>("/v1/me/introduction", "PATCH", {
    title: value.title.trim(), subtitle: value.subtitle.trim(), cover: value.cover?.reference || null,
    ...(includeContent ? {synopsis: value.synopsis, textAlign: value.textAlign, images: value.images.map(image => image.reference)} : {}),
  });
}
export const saveIntroductionVideo = (video: CoverReference | null) => api<{home: HomePage; version: number}>("/v1/me/introduction/video", "PATCH", {video});
