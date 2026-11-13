import { api } from "../../services/api";
export interface Photo {
  id: string;
  name: string;
  url: string;
  selected: boolean;
  note: string;
  labels: string[];
  type?: number;
}
export interface Project {
  id: string;
  name: string;
  status: number;
  optionalTotal: number;
  addPhotoAmount: number;
  passwordRequired: boolean;
  password?: string;
  netDiskUrl?: string;
  extractedCode?: string;
  noteEnabled: boolean;
  labelEnabled: boolean;
  labels: string[];
  remarks: string;
  allowDownloadDp: number;
  allowDownloadJx: number;
  originalTotal: number;
  selectedTotal: number;
  retouchedTotal: number;
  photos: Photo[];
  revision: string;
  round: string;
  screenshotAllowed: boolean;
  watermark: null | {type: number; content: string; opacity: number; size: number};
}
export interface CustomerProject extends Project {
  items: Photo[];
  selectedIds: string[];
  hasMore: boolean;
  page: number;
  downloadUrl: string;
  extractedCode: string;
}
export const statusNames = [
  "",
  "待上传",
  "待选片",
  "待精修",
  "待下载",
  "已完成",
];
export const getProject = (id: string) =>
  api<Project>(`/v1/me/selections/${encodeURIComponent(id)}`);
