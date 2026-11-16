import type { HomePage } from "../types/home";

export function homeCollection(home: HomePage, requested?: string): HomePage {
  const defaultCollection = home.menus?.find(menu => menu.kind === "works" && menu.fixed !== false)?.collectionId;
  const collection = requested || defaultCollection;
  if (!collection) return home;
  // 老作品没有作品集字段，沿用默认作品菜单；额外菜单仅展示明确关联的作品。
  const included = (item: {collectionId?: string}) => (item.collectionId || defaultCollection) === collection;
  return {...home,workCollectionId:collection, works: home.works.filter(included), categories: home.categories.filter(included)};
}
