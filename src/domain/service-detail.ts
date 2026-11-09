import type { ServicePackage } from "../types/home";
import {imageUrl} from "./image-url";

export function serviceImage(url: string, suffix: string) {
  return imageUrl(url, suffix);
}

export function serviceBodyImages(service: ServicePackage) {
  const cover = service.cover.split(/[?#]/, 1)[0];
  return (service.images || []).filter(url => url.split(/[?#]/, 1)[0] !== cover);
}

export function serviceParameterRows(service: ServicePackage) {
  const parameters = service.serviceParameters;
  if (!parameters || ![1, 2, 3].includes(parameters.type)) return [];
  const row = (icon: string, name: string, value: string | number | null | undefined) => ({icon, name, value: value ?? ""});
  if (parameters.type === 3) {
    const men = ["西装", "燕尾服", "伴郎服", "爸爸装", "男士中式"];
    const women = ["主纱", "出门纱", "敬酒服", "中式礼服", "伴娘服", "妈妈装"];
    return [row("brand", "服装品牌", parameters.brand),
      ...(parameters.choseManList || []).map(index => row("style", "款式类型", men[Number(index)])),
      ...(parameters.choseWoManList || []).map(index => row("style", "款式类型", women[Number(index)]))];
  }
  const rows = [row("duration", "拍摄时长", parameters.shootTime)];
  if (parameters.type === 1) rows.push(row("originals", "原片张数", `${parameters.ypTotal ?? ""}张`), row("retouch", "精修张数", `${parameters.jxTotal ?? ""}张`));
  else rows.push(row("originals", "拍摄机位", parameters.takePosition), row("retouch", "成片时长", `${parameters.timeTotal ?? ""}min`));
  rows.push(row("delivery", "产品交付", parameters.finishWay));
  if (parameters.dressNumber) rows.push(row("clothes", "服装数量", `${parameters.dressNumber}套`));
  if (parameters.type === 1 && Number(parameters.makeup) === 1) rows.push(row("makeup", "化妆跟妆", "提供化妆"));
  return rows;
}
