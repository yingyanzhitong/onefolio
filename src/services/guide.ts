import {api} from "./api";

export interface GuideAssets {
  steps: string[][];
  finishedImages: string[];
  finishedIcon: string;
  classifications: {value: 0 | 1; name: string; image: string}[];
}

export const getGuideAssets = () => api<GuideAssets>("/v1/public/guide", "GET", undefined, false);
