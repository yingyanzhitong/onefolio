import {systemAsset} from "./system-assets";
import type {Tenant} from "./types";
import {hasActiveMembership} from "./membership";

export const officialAccountGuide = {
  images: [
    systemAsset("official-account-1.png"),
    systemAsset("official-account-2.png"),
    systemAsset("official-account-3.png"),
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
