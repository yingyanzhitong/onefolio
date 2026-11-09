import type { Work } from "../../types/home";

export function waterfallImageHeight(work: Work, width: number, vertical: boolean) {
  return Math.max(vertical ? 200 : 244, Math.min(vertical ? 414 : 540, width / (Number(work.coverAspectRatio) || 1)));
}

export function appendWaterfall(columns: Work[][], items: Work[], heights: number[]) {
  const next = columns.map(column => [...column]);
  const start = heights[1] < heights[0] ? 1 : 0;
  items.forEach((work, index) => next[(start + index) % 2].push(work));
  return next;
}

export function waterfallColumnHeights(columns: Work[][], width: number, vertical: boolean, gap: number, measured: Map<string, number>) {
  return columns.map(column => column.reduce((height, work) => height + (waterfallImageHeight(work, width, vertical) + (measured.get(work.id) || 0) + gap), 0));
}

export function autoImageHeight(work: Work, width: number, vertical: boolean) {
  const value = work.coverAspectRatio;
  const pair = typeof value === "string" && value.includes(":") ? value.split(":").map(Number) : null;
  const ratio = pair ? pair[0] > 0 && pair[1] > 0 ? pair[0] / pair[1] : 0 : Number(value);
  return !ratio || ratio <= 0 ? 480 : Math.min(vertical ? 804 : 1052, Math.round(width / ratio));
}
