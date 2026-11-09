import Taro from "@tarojs/taro";

export interface WorkEditorPreferences {
  imageSavingAllowed: boolean;
  showCreatedAt: boolean;
  layout: 0 | 1 | 2;
}

export const WORK_EDITOR_PREFERENCES_KEY = "onefolio.workEditorPreferences:v1";
export const WORK_IMAGE_LAYOUT_KEY = "onefolio.workImageLayout:v1";

function read(key: string): unknown {
  try {return Taro.getStorageSync(key);} catch {return undefined;}
}
function isLayout(value: unknown): value is WorkEditorPreferences["layout"] {
  return value === 0 || value === 1 || value === 2;
}

// 原版 emptyWork 在应用启动时读取 CHECKGRAD，保存缓存则在每次新建时读取。
const initialLayout = read(WORK_IMAGE_LAYOUT_KEY);
const startupLayout = isLayout(initialLayout) ? initialLayout : 0;

export function newWorkPreferences(defaults?: {imageSavingAllowed?: boolean; showCreatedAt?: boolean}): WorkEditorPreferences {
  const value = read(WORK_EDITOR_PREFERENCES_KEY) as Partial<WorkEditorPreferences> | null;
  if (value && typeof value.imageSavingAllowed === "boolean" && typeof value.showCreatedAt === "boolean" && isLayout(value.layout)) {
    return {imageSavingAllowed: value.imageSavingAllowed, showCreatedAt: value.showCreatedAt, layout: value.layout};
  }
  return {imageSavingAllowed: defaults?.imageSavingAllowed !== false, showCreatedAt: defaults?.showCreatedAt !== false, layout: startupLayout};
}

export function rememberChosenWorkLayout(layout: WorkEditorPreferences["layout"]) {
  try {Taro.setStorageSync(WORK_IMAGE_LAYOUT_KEY, layout);} catch {}
}

export function rememberSavedWorkPreferences(value: WorkEditorPreferences) {
  try {
    Taro.setStorageSync(WORK_EDITOR_PREFERENCES_KEY, {
      imageSavingAllowed: value.imageSavingAllowed, showCreatedAt: value.showCreatedAt, layout: value.layout,
    });
  } catch {}
}
