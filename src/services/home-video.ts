import type { HomePage } from "../types/home";
import { api } from "./api";
import type { CoverReference } from "./covers";

export const saveHomeVideo = (video: CoverReference | null) => api<{home: HomePage; version: number}>("/v1/me/home/video", "PATCH", {video});
