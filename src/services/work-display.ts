import type { HomePage, WorkDisplay } from "../types/home";
import { api } from "./api";

export interface DisplayOption<Value> {
  name: string;
  value: Value;
  imageUrl: string;
}
export interface DisplaySettings {
  config: Required<WorkDisplay>;
  version: number;
  options: {
    layouts: DisplayOption<WorkDisplay["layoutType"]>[];
    classifications: DisplayOption<WorkDisplay["classifyStyle"]>[];
    headers: DisplayOption<boolean>[];
    namePositions: DisplayOption<WorkDisplay["opusShowPosition"]>[];
    helpImage: string;
  };
}
export const getWorkDisplay = () => api<DisplaySettings>("/v1/me/work-display");
export const updateWorkDisplay = (patch: Partial<WorkDisplay>) =>
  api<{home: HomePage; version: number; config: Required<WorkDisplay>}>("/v1/me/work-display", "PATCH", patch);
