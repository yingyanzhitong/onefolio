import type { HomePage } from "../../src/types/home";
import type { PostgresDatabase } from "./postgres";
import type { RedisStore } from "./redis-store";
import type { Observation } from "./observation";
export interface Env {
  DB: PostgresDatabase;
  STATE: RedisStore;
  CACHE: RedisStore;
  DESKTOP_ORIGINS?: string;
  WEB_APP_URL?: string;
  API_VERSION?: string;
  APP_ENV: string;
  LOCAL_UPLOAD_URL?: string;
  DEFAULT_HOME_ID: string;
  COS_BUCKET: string;
  COS_REGION: string;
  CDN_BASE_URL: string;
  CDN_AUTH_KEY?: string;
  COS_SECRET_ID?: string;
  COS_SECRET_KEY?: string;
  COS_FETCH?: typeof fetch;
  CLOUD_FETCH?: typeof fetch;
  CLOUD_SECRET_ID?: string;
  CLOUD_SECRET_KEY?: string;
  WECHAT_FETCH?: typeof fetch;
  WECHAT_APP_ID?: string;
  WECHAT_APP_SECRET?: string;
  WECHAT_VIRTUAL_OFFER_ID?: string;
  WECHAT_VIRTUAL_APP_KEY?: string;
  WECHAT_VIRTUAL_ENV?: string;
  WECHAT_REMINDER_TEMPLATES?: string;
  WECHAT_CODE_ENV?: "release" | "trial" | "develop";
  MEDIA_RELEASE_TENANTS?: string;
  OBS?: Observation;
}
export interface Tenant {
  member_status?: number | null;
  membership_expires_at?: number | null;
  actor_id?: string;
  collaboration_role?: "owner" | "full" | "limited";
  role?: "user" | "admin";
  status?: "active" | "closing" | "closed";
  auth_version?: number;
  id: string;
  plan: "basic" | "advanced" | "professional" | "team";
  home_json: string;
  version: number;
  published: number;
  quota_bytes: number;
  used_bytes: number;
  reserved_bytes: number;
}
export interface Upload {
  id: string;
  tenant_id: string;
  request_key: string;
  original_name: string;
  mime: string;
  expected_size: number;
  staging_key: string;
  object_key: string;
  lease_token: string | null;
  lease_until: number | null;
  status: "reserved" | "complete" | "expired";
  url: string | null;
  expires_at: number;
  created_at: number;
  released_at: number | null;
}
export type { HomePage };
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function requireValue(value: unknown, message: string): asserts value {
  if (!value) throw new ApiError(400, "INVALID_INPUT", message);
}
export function text(
  value: unknown,
  name: string,
  max = 200,
  required = true,
): string {
  requireValue(
    typeof value === "string" &&
      value.length <= max &&
      (!required || value.trim().length > 0),
    `${name}格式不正确`,
  );
  return value.trim();
}
export const now = () => Math.floor(Date.now() / 1000);
