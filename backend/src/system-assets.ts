// 系统演示素材使用独立的共享目录；API 响应统一签发 CDN 短时访问地址。
export const SYSTEM_ASSET_PREFIX = "/yingji/published/_system/20261116/";
export const systemAsset = (file: string) => `https://media.one-folio.cloud${SYSTEM_ASSET_PREFIX}${file}`;
export const systemAssets = {
  "default-watermark.png": systemAsset("default-watermark.png"),
};
