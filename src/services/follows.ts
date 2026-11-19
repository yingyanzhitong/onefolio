import {api} from "./api";

export type FollowKind = "following" | "followers";
export interface FollowSummary {followingCount: number; followerCount: number}
export interface FollowProfile {id: string; name: string; avatarUrl: string; canVisit: boolean}
interface FollowPage {items: FollowProfile[]; nextBefore: number}
interface FollowState {following: boolean}

export const getFollowSummary = () => api<FollowSummary>("/v1/me/follows/summary");
export const getFollowPage = (kind: FollowKind, before = 0) =>
  api<FollowPage>(`/v1/me/follows?kind=${kind}&before=${before}`);
const followPath = (id: string) => `/v1/me/follows/home/${encodeURIComponent(id)}`;
export const getFollowState = (id: string) => api<FollowState>(followPath(id));
export const changeFollow = (id: string, following: boolean) => api<FollowState>(followPath(id), "PATCH", {following});
