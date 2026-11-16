const collator = new Intl.Collator("zh-CN", {numeric: true});
export function compareSelectionPhotos(a: Record<string, any>, b: Record<string, any>, project: Record<string, any>) {
  const compare = (left: unknown, right: unknown) => collator.compare(String(left ?? ""), String(right ?? ""));
  const sort = Number(project.sortSetting || 0);
  const order = sort === 1 ? compare(a.name, b.name) : sort === 2
    ? compare(a.shootingTime, b.shootingTime) : compare(a.createTime, b.createTime);
  return (Number(project.sortType) === 1 ? -1 : 1) * (order || compare(a.id, b.id));
}
