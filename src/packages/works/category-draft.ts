interface CategoryDraft {key: string; ids: string[]}
let draft: CategoryDraft | null = null;
export function beginWorkCategories(key: string, ids: string[]) {draft = {key, ids: [...ids]};}
export function readWorkCategories() {return draft;}
export function changeWorkCategories(ids: string[]) {if (draft) draft = {...draft, ids: [...ids]};}
export function clearWorkCategories(key: string) {if (draft?.key === key) draft = null;}
