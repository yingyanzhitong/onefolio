import type { HomePage, WorkDisplay } from "../types/home";

export function workDisplay(home: HomePage): Required<WorkDisplay> {
  return {
    classifyStyle: 0,
    layoutType: 0,
    opusShowPosition: home.showWorkNames ? 0 : 2,
    hideAll: false,
    ...home.workDisplay,
    showHeaders: home.workDisplay?.showHeaders !== false,
  };
}
