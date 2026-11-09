import {api} from "./api";
import type {WatermarkSettings} from "../types/watermark";

export interface WatermarkInfo {config: WatermarkSettings; eligible: boolean; version: number; backgroundUrl: string; previewUrl: string}
export const getWatermark = () => api<WatermarkInfo>("/v1/me/watermark");
export const previewWatermark = (config: WatermarkSettings) => api<{url: string}>("/v1/me/watermark/preview", "POST", {...config});
export const saveWatermark = (config: WatermarkSettings) => api<{config: WatermarkSettings; version: number}>("/v1/me/watermark", "PATCH", {...config});
