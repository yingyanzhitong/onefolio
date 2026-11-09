import {api} from "./api";

export interface CalendarInfo {
  homeId: string;
  name: string;
  cover: string;
  quote: string;
  shareCodeUrl: string;
  formalShareCodeAvailable: boolean;
}
export const getPhotoCalendar = () => api<CalendarInfo>("/v1/me/photo-calendar");

export function calendarCover(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  try {
    const decoded = /^https?:\/\//i.test(value) ? value : decodeURIComponent(value);
    return /^https?:\/\//i.test(decoded) ? decoded : fallback;
  } catch {return fallback;}
}
