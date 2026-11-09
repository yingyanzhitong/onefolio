interface PasswordDraft {key: string; enabled: boolean; existing: boolean; password: string}
let draft: PasswordDraft | null = null;
export function beginWorkPassword(key: string, existing: boolean) {draft = {key, enabled: existing, existing, password: ""};}
export function readWorkPassword() {return draft;}
export function changeWorkPassword(enabled: boolean, password: string) {if (draft) draft = {...draft, enabled, password};}
export function workPasswordPatch() {
  if (!draft || draft.existing && draft.enabled && !draft.password) return {};
  return {accessPassword: draft.enabled ? draft.password : null};
}
export function clearWorkPassword(key: string) {if (draft?.key === key) draft = null;}
