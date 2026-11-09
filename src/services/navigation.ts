import type { NavigationMenu } from "../domain/navigation";
import { api } from "./api";

export interface NavigationResult {
  items: NavigationMenu[];
  version: number;
}
export const getNavigation = () => api<NavigationResult>("/v1/me/navigation");
export const updateNavigation = (id: string, patch: {name?: string; enabled?: boolean}) =>
  api<NavigationResult>(`/v1/me/navigation/${encodeURIComponent(id)}`, "PATCH", patch);
