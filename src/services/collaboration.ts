import {api, saveSession, type Session} from "./api";
import type {CollaborationInfo, CollaborationPermission, CollaborationInvitation, CollaborationWorkspace} from "../domain/collaboration";
export const getCollaboration = () => api<CollaborationInfo>("/v1/me/collaboration");
export const getCollaborationWorkspaces = () => api<{items: CollaborationWorkspace[]}>("/v1/me/collaboration/workspaces");
export const createCollaborationInvitation = (permission: CollaborationPermission) => api<{id: string; token: string; permission: CollaborationPermission; expiresAt: number}>("/v1/me/collaboration/invitations", "POST", {permission});
export const getCollaborationInvitation = (token: string) => api<CollaborationInvitation>(`/v1/collaboration/invitations/${token}`, "GET", undefined, false);
export async function acceptCollaborationInvitation(token: string) {
  const value = await api<Session>(`/v1/me/collaboration/invitations/${token}/accept`, "POST", {});
  saveSession(value);
}
export async function switchCollaborationWorkspace(workspaceId: string) {
  const value = await api<Session>("/v1/me/collaboration/switch", "POST", {workspaceId});
  saveSession(value);
}
export const changeCollaborationMember = (id: string, permission: CollaborationPermission) => api(`/v1/me/collaboration/members/${encodeURIComponent(id)}`, "PATCH", {permission});
export const removeCollaborationMember = (id: string) => api(`/v1/me/collaboration/members/${encodeURIComponent(id)}`, "DELETE");
export const revokeCollaborationInvitation = (id: string) => api(`/v1/me/collaboration/invitations/${id}`, "DELETE");
