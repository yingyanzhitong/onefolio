import type {Tenant} from "./types";
import {hasActiveMembership} from "./membership";

export const officialAccountGuide = {
  images: [
    "https://image.toshow.cc/qiniu/v_home/1/homeCover/1f205a3295e043cf8e8c6eb0c14cf1c5.png",
    "https://image.toshow.cc/qiniu/v_home/1/homeCover/cdb76c9d268d41a6b47c0db262542463.png",
    "https://image.toshow.cc/qiniu/v_home/1/homeCover/6905227e0e9448bab58f185397fd2a35.png",
  ],
};

export function officialAccountPaths(tenant: Tenant) {
  const uid = btoa(tenant.id);
  return {
    eligible: hasActiveMembership(tenant),
    items: [
      {name: "首页", path: `pages/tab-page/pageIndex?uid=${uid}&isShare=1`},
      {name: "作品页", path: `pages/tab-page/page-work?uid=${uid}&isShare=1`},
      {name: "关于页", path: `pages/tab-page/page-about?uid=${uid}&isShare=1`},
    ],
    website: "https://one-folio.cloud/",
  };
}
