import {api} from "./api";
import type {CollaborationInfo} from "../domain/collaboration";

export const getCollaboration = () => api<CollaborationInfo>("/v1/me/collaboration");
