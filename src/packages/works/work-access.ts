import {api, session} from "../../services/api";
import type {Work} from "../../types/home";

const path = (homeId: string, workId: string) => `/v1/me/work-access/${encodeURIComponent(homeId)}/${encodeURIComponent(workId)}`;
export const readWorkAccess = (homeId: string, workId: string) => api<{granted: boolean; work?: Work}>(path(homeId, workId));
export function unlockWorkAccess(homeId: string, workId: string, password: string) {
  const authenticated = Boolean(session());
  return api<{work: Work}>(authenticated ? path(homeId, workId) : `/v1/public/homes/${encodeURIComponent(homeId)}/works/${encodeURIComponent(workId)}/unlock`, "POST", {password}, authenticated);
}
