import type {HomePage, Work, WorkMedia} from "../types/home";
import {workDisplay} from "./work-display";

export function workDetailRoute(params: Record<string, string | undefined>) {
  if (params.scene) {
    let scene = params.scene;
    try {scene = decodeURIComponent(scene);} catch {}
    const values = Object.fromEntries(scene.split("&").map(pair => pair.split("=")));
    return {homeId: values.u, workId: values.i, shared: true};
  }
  return {homeId: params.home || params.userId, workId: params.id || params.workId, shared: params.isShare === "1"};
}

export function imageRatio(value?: string | number) {
  if (typeof value === "string" && value.includes(":")) {
    const [width, height] = value.split(":").map(Number);
    return width > 0 && height > 0 ? width / height : 0;
  }
  const ratio = Number(value);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : 0;
}

export function workMedia(work: Work): WorkMedia[] {
  if (work.detail) return work.detail.media;
  const images = work.images.length ? work.images : work.videoUrl ? [] : [work.cover];
  return [...images.filter(Boolean).map((url, index) => ({id: `image-${index}`, type: 0 as const, url})),
    ...(work.videoUrl ? [{id: "video", type: 1 as const, url: work.videoUrl, poster: work.cover}] : [])];
}

export function workPhotos(work: Work, home: HomePage) {
  const media = workMedia(work), images = media.filter(item => item.type === 0);
  const address = (url: string) => url.split(/[?#]/, 1)[0];
  const {headerImage} = work;
  const cover: WorkMedia | undefined = headerImage
    ? images.find(item => address(item.url) === address(headerImage)) || {id: "header", type: 0, url: headerImage}
    : !work.detail && work.cover && images.length ? {id: "cover", type: 0, url: work.cover} : images.find(item => item.isCover) || images[0];
  const showHeader = work.detail?.showHeader ?? workDisplay(home).showHeaders;
  const body = images.filter(item => !showHeader || (headerImage || !item.isCover) && address(item.url) !== address(cover?.url || ""));
  const seen = new Set<string>();
  return {cover, showHeader: Boolean(showHeader && cover), body: body.filter(item => {
    const key = address(item.url);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  })};
}

export interface SizedWorkPhoto extends WorkMedia {width: number; height: number}
export function nextWorkPhotoLimit(current: number, total: number, layout: 0 | 1 | 2) {
  const count = Math.min(layout === 0 ? 11 : 20, total - current);
  return count > 0 && current + count <= 500 ? current + count : current;
}
export function waterfallPhotos(images: SizedWorkPhoto[]) {
  const columns: SizedWorkPhoto[][] = [[], []], heights = [0, 0];
  for (const item of images) {
    const column = heights[0] <= heights[1] ? 0 : 1;
    columns[column].push(item); heights[column] += 375 * item.height / item.width + 2;
  }
  return columns;
}
export function compositionPhotos(images: SizedWorkPhoto[]) {
  const rows: SizedWorkPhoto[][] = [];
  for (let index = 0; index < images.length; index++) {
    const current = images[index], next = images[index + 1];
    if (current.height > current.width && next && next.height > next.width) {rows.push([current, next]); index++;}
    else rows.push([current]);
  }
  return rows;
}
