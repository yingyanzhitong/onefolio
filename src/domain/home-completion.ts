import type {HomePage} from "../types/home";

/** 十项对外展示内容各占10%，只计算已保存的资料。 */
export function homeCompletion(home: HomePage): number {
  const filled = (value?: string) => Boolean(value?.trim());
  const intro = home.brandIntroduction;
  return [
    filled(home.logo),
    filled(home.name),
    filled(home.phone),
    filled(home.wechat) || filled(home.qrCode),
    filled(home.district) || filled(home.address),
    filled(home.synopsis),
    home.covers.some(filled) || filled(home.coverVideo),
    filled(intro?.synopsis) || intro?.images?.some(filled) || filled(intro?.videoUrl),
    home.works.some(item => item.published !== false),
    home.services.some(item => item.published !== false),
  ].filter(Boolean).length * 10;
}
