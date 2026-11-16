export type CollaborationPermission = "full" | "limited";
export const collaborationPermissionNames = {full: "权限一致", limited: "受限管理"};
export interface CollaborationInfo {
  eligible: boolean;
  members: {id: string; name: string; logo: string; permission: CollaborationPermission; createdAt: number}[];
  invitations: {id: string; permission: CollaborationPermission; createdAt: number; expiresAt: number}[];
}
export interface CollaborationInvitation {
  ownerId: string; name: string; logo: string; permission: CollaborationPermission; expiresAt: number; accepted: boolean;
}
export interface CollaborationWorkspace {
  id: string; name: string; logo: string; permission: "owner" | CollaborationPermission; available: boolean;
}
