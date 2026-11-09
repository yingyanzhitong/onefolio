import type {Work} from "../types/home";
export function orderedWorks(works: Work[], categoryId = "") {
  return works.map((work,index)=>({work,index})).sort((a,b)=>Number(Boolean(b.work.pinned))-Number(Boolean(a.work.pinned)) ||
    (categoryId ? (a.work.categoryOrder?.[categoryId] ?? a.index) - (b.work.categoryOrder?.[categoryId] ?? b.index) : a.index-b.index)).map(item=>item.work);
}
export function recentlyUpdatedWorks(works: Work[]) {
  const timestamp = (work: Work) => {
    const value = Date.parse(work.updatedAt || work.date || "");
    return Number.isFinite(value) ? value : 0;
  };
  return [...works].sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) || timestamp(b)-timestamp(a));
}
