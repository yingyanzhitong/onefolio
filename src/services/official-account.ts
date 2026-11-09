import {api} from "./api";

export interface OfficialAccountPaths {
  eligible: boolean;
  items: Array<{name: string; path: string}>;
  website: string;
}
export const getOfficialAccountGuide = () => api<{images: string[]}>("/v1/public/official-account-guide", "GET", undefined, false);
export const getOfficialAccountPaths = () => api<OfficialAccountPaths>("/v1/me/official-account-paths");
