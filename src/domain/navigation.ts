import type { HomeMenu, HomePage } from "../types/home";

export interface NavigationMenu extends HomeMenu {
  id: string;
  enabled: boolean;
  fixed: boolean;
  orderNumber: number;
}

const defaults: NavigationMenu[] = [
  {id: "home", kind: "home", name: "首页", enabled: true, fixed: true, orderNumber: 1},
  {id: "works", kind: "works", name: "作品", enabled: true, fixed: true, orderNumber: 2},
  {id: "services", kind: "services", name: "套餐", enabled: true, fixed: false, orderNumber: 3},
  {id: "about", kind: "about", name: "关于", enabled: true, fixed: false, orderNumber: 4},
];

export function navigationMenus(home: HomePage): NavigationMenu[] {
  if (!home.menus) return defaults.map(menu => ({...menu}));
  const menus = home.menus.map((menu, index) => ({
    ...menu,
    id: menu.id || `${menu.kind}-${index}`,
    enabled: menu.enabled !== false,
    fixed: menu.fixed ?? (menu.kind === "home" || (menu.kind === "works" && !menu.collectionId)),
    orderNumber: menu.orderNumber ?? index + 1,
  }));
  // 老数据只保存已启用菜单。缺少的标准菜单追加到尾部，保留已有菜单顺序。
  for (const menu of defaults) {
    if (!menus.some(item => item.kind === menu.kind))
      menus.push({...menu, enabled: false, orderNumber: menus.length + 1});
  }
  return menus.sort((left, right) => left.orderNumber - right.orderNumber);
}
