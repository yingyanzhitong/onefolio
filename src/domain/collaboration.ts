export interface CollaborationInfo {
  eligible: boolean;
  passwordPhones: string[];
}

export function collaborationLoginPhone(info: CollaborationInfo, currentMobile?: string) {
  if (currentMobile && info.passwordPhones.includes(currentMobile)) return currentMobile;
  return info.passwordPhones.length === 1 ? info.passwordPhones[0] : "";
}
