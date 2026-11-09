import type {Category} from "../types/home";
export function flattenedCategories(items: Category[]): Category[] {
  return items.flatMap(item=>[item,...flattenedCategories(item.children||[])]);
}
export function workCategory(items: Category[], id: string) {
  return flattenedCategories(items).find(item=>item.id===id);
}
