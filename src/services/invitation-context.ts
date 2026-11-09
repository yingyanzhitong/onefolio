import Taro from "@tarojs/taro";

const invitationKey = "yingji.invitation";
const lifetime = 7 * 86400 * 1000;

export function pendingInvitation(): string | undefined {
  const value = Taro.getStorageSync(invitationKey);
  if (value && /^[a-f0-9]{24}$/.test(value.code) && Number.isFinite(value.receivedAt) &&
      value.receivedAt <= Date.now() && Date.now() - value.receivedAt < lifetime) return value.code;
  return undefined;
}

export function captureInvitation(code: unknown) {
  const current = Taro.getStorageSync("yingji.session");
  if (current?.token && current.expiresAt * 1000 > Date.now() || pendingInvitation()) return;
  if (typeof code === "string" && /^[a-f0-9]{24}$/.test(code))
    Taro.setStorageSync(invitationKey, {code, receivedAt: Date.now()});
}

export function clearInvitation() {
  Taro.removeStorageSync(invitationKey);
}
