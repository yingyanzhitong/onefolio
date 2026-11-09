import type {HomePage} from "../types/home";

export function workListMember(home: HomePage) {
  return home.workListMemberActive ?? ![0, 5].includes(home.memberStatus ?? 2);
}
export function workListShare(home: HomePage, category: string, params: Record<string, string | undefined>, standalone: boolean) {
  const values = {home: home.id, [standalone ? "tabId" : "category"]: category, isShare: "1", menu: params.menu, cid: params.cid, template: params.template};
  const query = Object.entries(values).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}=${encodeURIComponent(value!)}`).join("&");
  return {title: home.name, path: `/${standalone ? "packages/works/list" : "pages/works/index"}?${query}`, query};
}
