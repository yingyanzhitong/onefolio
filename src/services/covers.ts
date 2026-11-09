import Taro from "@tarojs/taro";
import type { HomePage } from "../types/home";
import { api, uploadProfileImage, type LocalMediaFile } from "./api";

export type CoverReference = {url: string} | {mediaId: string};
export interface CoverImage {key: string; url: string; reference: CoverReference}
export const existingCover = (url: string, index = 0): CoverImage => ({key: `${index}-${url}`, url, reference: {url}});
export const saveCovers = (covers: CoverImage[], shareCover: CoverImage | null) => api<{home: HomePage; version: number}>("/v1/me/covers", "PATCH", {
  covers: covers.map(image => image.reference), shareCover: shareCover?.reference || null,
});
export async function coverFile(path: string): Promise<LocalMediaFile> {
  const [file, image] = await Promise.all([Taro.getFileInfo({filePath: path}), Taro.getImageInfo({src: path})]);
  if (!("size" in file)) throw new Error("图片读取失败，请重新选择");
  const mime = image.type === "jpg" ? "image/jpeg" : `image/${image.type}`;
  if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) throw new Error("仅支持JPEG、PNG、WebP图片");
  return {path, size: file.size, mime};
}
export async function uploadCover(file: LocalMediaFile): Promise<CoverImage> {
  const image = await uploadProfileImage(file, "home-cover");
  return {key: image.id, url: image.url, reference: {mediaId: image.id}};
}
