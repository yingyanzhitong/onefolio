import {api, session} from "./api";

export interface AccountSecurity {
  mobile: string;
  hasPassword: boolean;
  smsConfigured: boolean;
  closure: {eligible: boolean; isNotMember: boolean; notEditPassword: boolean};
}

export function getAccountSecurity() {
  const phone = session()?.mobile || "";
  return api<AccountSecurity>(`/v1/me/account/security?phone=${encodeURIComponent(phone)}`);
}

export const changeAccountPassword = (phone: string, password: string, oldPassword?: string) =>
  api("/v1/me/account/password", "PATCH", {phone, password, ...(oldPassword !== undefined ? {oldPassword} : {})});

export const requestAccountClosure = () => api<{ok: boolean; dueAt: number}>("/v1/me/account/closure", "POST", {confirm: true});

export const smsUnavailableMessage = "短信服务尚未开通，暂时无法换绑手机号或找回密码。你可以继续使用微信一键登录。";
