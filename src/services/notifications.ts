import {api, session} from "./api";

export interface NotificationSummary {unreadCount: number; throughId: number;}
export interface NotificationItem {
  id: number;
  title: string;
  content: string;
  destination: "" | "membership" | "referrals" | "storage";
  path?: string;
  createdAt: number;
  readAt: number;
}
export interface NotificationPage extends NotificationSummary {items: NotificationItem[]; nextBefore: number;}
const listeners = new Set<() => void>();
let cached: {token: string; summary: NotificationSummary} | null = null;
let pending: {token: string; promise: Promise<void>} | null = null;
let revision = 0;
let refreshedAt = 0;

export function unreadCount() {
  return cached?.token === session()?.token ? cached?.summary.unreadCount || 0 : 0;
}
export function subscribeNotifications(listener: () => void) {
  listeners.add(listener);
  return () => {listeners.delete(listener);};
}
function publish(token: string, summary: NotificationSummary) {
  if (token !== session()?.token) return;
  cached = {token, summary};
  refreshedAt = Date.now();
  listeners.forEach(listener => listener());
}
export function refreshNotifications(force = false) {
  const token = session()?.token;
  if (!token) return Promise.resolve();
  if (pending?.token === token) return pending.promise;
  if (!force && cached?.token === token && Date.now() - refreshedAt < 30000) return Promise.resolve();
  const requestRevision = revision;
  const promise = api<NotificationSummary>("/v1/me/notifications/summary").then(summary => {
    if (requestRevision === revision) publish(token, summary);
  }).finally(() => {if (pending?.promise === promise) pending = null;});
  pending = {token, promise};
  return promise;
}
export async function getNotifications(before = 0) {
  const token = session()?.token, requestRevision = revision;
  const page = await api<NotificationPage>(`/v1/me/notifications?before=${before}`);
  if (token && requestRevision === revision) publish(token, page);
  return page;
}
export async function markNotificationsRead(input: {id: number} | {throughId: number}) {
  const token = session()?.token;
  revision++;
  const summary = await api<NotificationSummary>("/v1/me/notifications/read", "POST", input);
  revision++;
  if (token) publish(token, summary);
  return summary;
}
