import Taro from "@tarojs/taro";
import type { HomePage } from "../../types/home";
export const notice = (title: string) => {
  void Taro.showToast({ title, icon: "none" });
};
function routeContext(keepShareEntry = true) {
  const params = Taro.getCurrentInstance().router?.params;
  return `${params?.template ? `&template=${encodeURIComponent(params.template)}` : ""}${keepShareEntry && params?.isShare === "1" ? "&isShare=1" : ""}${params?.ownerPreview === "1" ? "&ownerPreview=1" : ""}`;
}
export function openWorks(categoryId = "", services = false, homeId = "demo") {
  void Taro.navigateTo({
    url: `/pages/${services ? "services" : "works"}/index?category=${encodeURIComponent(categoryId)}&kind=${services ? "services" : "works"}&home=${encodeURIComponent(homeId)}${routeContext()}`,
  });
}
export function openDetail(
  id: string,
  kind: "work" | "service" = "work",
  homeId = "demo",
) {
  void Taro.navigateTo({
    url: kind === "service"
      ? `/packages/services/detail?id=${encodeURIComponent(id)}&home=${encodeURIComponent(homeId)}${routeContext(false)}`
      : `/packages/works/detail?id=${encodeURIComponent(id)}&home=${encodeURIComponent(homeId)}${routeContext(false)}`,
  });
}
export function openSearch(homeId: string, services = false) {
  void Taro.navigateTo({
    url: `/pages/search/index?home=${encodeURIComponent(homeId)}&kind=${services ? "services" : "works"}${routeContext()}`,
  });
}
export async function callPhone(home: HomePage) {
  const phones = home.phone.split(",").map(value => value.trim()).filter(Boolean);
  if (!phones.length) return notice("未提供");
  try {
    const phoneNumber = phones.length === 1 ? phones[0] : phones[(await Taro.showActionSheet({alertText: "点击拨打电话", itemList: phones})).tapIndex];
    await Taro.makePhoneCall({phoneNumber});
  } catch {}
}
export async function openLocation(home: HomePage) {
  if (!home.latitude || !home.longitude) return notice("未提供");
  try {
    await Taro.openLocation({
      latitude: Number(home.latitude),
      longitude: Number(home.longitude),
      address: home.address,
    });
  } catch {}
}

export function openSchedule(homeId: string) {
  void Taro.navigateTo({url: `/packages/schedule/public?home=${encodeURIComponent(homeId)}`}).catch(() => notice("页面打开失败，请重试"));
}

export function openBooking(homeId: string, service = "") {
  void Taro.navigateTo({url: `/packages/booking/create?home=${encodeURIComponent(homeId)}${service ? "&service="+encodeURIComponent(service) : ""}`}).catch(() => notice("页面打开失败，请重试"));
}
