import type { HomePage } from "../types/home";
import {imageUrl} from "./image-url";

export const DEFAULT_HOME_SHARE_IMAGE = "/static/reference/default-home-share.jpg";

export function homeFavoriteQuery(homeId: string, visitorId: string) {
  return [["home", homeId], ["visitorId", visitorId]]
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
}

export function homeFavoriteImage(home: HomePage | null) {
  return imageUrl(home?.covers[0] || DEFAULT_HOME_SHARE_IMAGE, 500);
}

export function homeShareImage(home: HomePage | null, processed = true) {
  const image = home?.shareCover || home?.covers[0] || DEFAULT_HOME_SHARE_IMAGE;
  return processed ? imageUrl(image, "?imageView2/1/w/500/h/400/q/85") : image;
}
