import {api} from "./api";

export interface StorageRequest {
  id: string;
  additionalGiB: number;
  status: "pending" | "applied" | "cancelled";
  createdAt: number;
  resolvedAt: number | null;
  quotaAfterBytes: number | null;
}
export interface StorageInfo {
  quota: {totalBytes: number; usedBytes: number; reservedBytes: number; availableBytes: number; baseBytes: number; expansionBytes: number};
  eligible: boolean;
  remainingMonths: number | null;
  offers: {id: string; additionalGiB: number; monthlyPrice: number}[];
  paymentAvailable: boolean;
  mode: "manual" | "virtual";
  paymentProducts?: {productId: string; additionalGiB: number; monthlyPrice: number; totalFen?: number | null}[];
  requests: StorageRequest[];
}
export const getStorage = () => api<StorageInfo>("/v1/me/storage");
export const requestStorage = (offerId: string, requestKey: string) => api<StorageRequest>("/v1/me/storage/requests", "POST", {offerId, requestKey});
export const cancelStorage = (id: string) => api<StorageRequest>(`/v1/me/storage/requests/${id}`, "DELETE");
export function storageAmount(bytes: number) {
  if (bytes === 0) return "0G";
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(bytes < 1024 ** 2 ? 2 : 1)}M`;
  return `${Number((bytes / 1024 ** 3).toFixed(2))}G`;
}
