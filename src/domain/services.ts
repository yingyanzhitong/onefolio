import type { HomePage } from "../types/home";

export function servicePackages(home: HomePage) {
  const items = [...home.services];
  switch (home.serviceSort || 0) {
    case 1:
      return items.sort((left, right) => (left.amount || 0) - (right.amount || 0));
    case 2:
      return items.sort((left, right) => (right.amount || 0) - (left.amount || 0));
    case 3:
      return items;
    default:
      return items.sort((left, right) => (right.createdAt || 0) - (left.createdAt || 0));
  }
}
