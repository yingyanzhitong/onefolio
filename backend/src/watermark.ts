import {systemAsset} from "./system-assets";
import {hasActiveMembership} from "./membership";
import {ApiError, requireValue, type HomePage, type Tenant} from "./types";
import type {WatermarkSettings} from "../../src/types/watermark";
import {APP_NAME} from "../../src/config/brand";

const template = systemAsset("coast.jpg");
const previewBase = template + "?imageMogr2/thumbnail/1000x/quality/75/interlace/1";

export function watermarkSettings(home: HomePage): WatermarkSettings {
  return home.watermark || {enabled: false, content: APP_NAME, distribution: 0, transparency: 25};
}
function base64url(text: string) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function watermarkOperation(config: WatermarkSettings, size = 46) {
  if (!config.enabled || !config.content) return "";
  const placement = config.distribution === 1 ? "/gravity/center" : "/gravity/SouthEast/dx/45/dy/20";
  const tile = config.distribution === 2 ? "/batch/1/spacing/80/degree/45" : "";
  return `watermark/2/text/${base64url(config.content)}/fontsize/${size}/dissolve/${config.transparency}${placement}/fill/I0ZGRkZGRg${tile}/shadow/15`;
}
export function watermarkedHome(home: HomePage): HomePage {
  const suffix = watermarkOperation(watermarkSettings(home));
  return suffix ? {...home, watermarkSuffix: suffix} : home;
}
export function watermarkPreview(config: WatermarkSettings) {
  const operation = watermarkOperation({...config, transparency: 25}, 39);
  return previewBase + (operation ? "|" + operation : "");
}
export function watermarkInfo(tenant: Tenant) {
  const config = watermarkSettings(JSON.parse(tenant.home_json) as HomePage);
  const eligible = hasActiveMembership(tenant);
  const displayed = {...config, enabled: config.enabled && eligible};
  return {config: displayed, eligible, version: tenant.version,
    backgroundUrl: template + "?imageMogr2/thumbnail/1080x/quality/60", previewUrl: watermarkPreview(displayed)};
}
export function validateWatermark(input: Record<string, unknown>, allowEmptyContent = false): WatermarkSettings {
  const keys = ["enabled", "content", "distribution", "transparency"];
  requireValue(Object.keys(input).length === keys.length && Object.keys(input).every(key => keys.includes(key)), "水印字段无效");
  requireValue(typeof input.enabled === "boolean", "水印开关无效");
  requireValue(typeof input.content === "string" && (allowEmptyContent || input.content.length > 0) && input.content.length <= 10, "请输入1至10字水印内容");
  requireValue([0, 1, 2].includes(input.distribution as number), "水印分布无效");
  requireValue(typeof input.transparency === "number" && Number.isInteger(input.transparency) && input.transparency >= 1 && input.transparency <= 100, "水印透明度无效");
  return input as unknown as WatermarkSettings;
}
export function requireWatermarkMember(tenant: Tenant) {
  if (!hasActiveMembership(tenant)) throw new ApiError(403, "WATERMARK_PLAN_REQUIRED", "作品水印为VIP用户专属功能请开通会员后使用");
}
