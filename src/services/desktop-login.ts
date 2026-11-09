import { api, getAccount, loginWithWechat, session } from "./api";

export interface DesktopLoginTicket {
  id: string;
  status:
    "pending" | "scanned" | "approved" | "claimed" | "denied" | "cancelled";
  expiresAt: number;
  clientName: string;
}
export const scanDesktopLogin = (id: string) =>
  api<DesktopLoginTicket>(
    `/v1/auth/desktop-wechat/${id}/scan`,
    "POST",
    {},
    false,
  );
export async function confirmDesktopLogin(id: string) {
  if (!session()) await loginWithWechat();
  return api<DesktopLoginTicket>(
    `/v1/auth/desktop-wechat/${id}/confirm`,
    "POST",
    { approve: true, agreementAccepted: true },
  );
}
export const denyDesktopLogin = (id: string) =>
  api<DesktopLoginTicket>(
    `/v1/auth/desktop-wechat/${id}/deny`,
    "POST",
    {},
    false,
  );
export const desktopLoginAccount = async () =>
  session() ? (await getAccount()).home.name : "";
