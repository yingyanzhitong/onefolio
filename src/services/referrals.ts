import {api} from "./api";

export interface ReferralInfo {
  code: string;
  registered: number;
  purchased: number;
  appliedDays: number;
  pendingDays: number;
  total: number;
  page: number;
  pageSize: number;
  records: {id: string; kind: "welcome" | "registration" | "purchase"; days: number; createdAt: number; appliedAt: number}[];
  membership: {active: boolean; expiresAt: string; plan: string};
  rules: string[];
  paymentAvailable: boolean;
}

export const getReferrals = (page = 1) => api<ReferralInfo>(`/v1/me/referrals?page=${page}`);
