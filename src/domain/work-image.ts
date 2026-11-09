import {serviceImage} from "./service-detail";
import {imageUrl} from "./image-url";

export function workImage(url: string, suffix: string, watermark?: string) {
  const processed = suffix ? serviceImage(url, suffix) : url;
  if (!watermark) return processed;
  if (processed.includes(watermark)) return processed;
  const marked = imageUrl(processed, watermark);
  if (marked !== processed) return marked;
  if (/[?&](?:imageView2|imageMogr2|watermark)\//.test(processed)) return processed + "|" + watermark;
  return url + (url.includes("?") ? "&" : "?") + watermark;
}
