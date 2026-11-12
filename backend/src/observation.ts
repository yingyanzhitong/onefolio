export type LogLevel = "info" | "warn" | "error";
export interface Observation {
  requestId: string;
  instanceId: string;
  version: string;
  uploadId?: string;
  emit(level: LogLevel, event: string, fields?: Record<string, unknown>): void;
}
export function observe(env: {OBS?: Observation}, level: LogLevel, event: string, fields: Record<string, unknown> = {}) {
  env.OBS?.emit(level, event, fields);
}
export function routeName(path: string) {
  return path.split("?")[0]
    .replace(/(\/public\/selections\/)[^/]+/, "$1:shareKey")
    .replace(/(\/public\/homes\/)[^/]+/, "$1:homeId")
    .replace(/(\/me\/likes\/)[^/]+/, "$1:homeId")
    .replace(/\b[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}\b/gi, ":id")
    .replace(/\b[a-f\d]{64}\b/gi, ":token");
}
export function safeText(value: string, secrets: string[] = []) {
  let text = value;
  for (const secret of secrets) if (secret.length >= 4) text = text.replaceAll(secret, "[REDACTED]");
  return text.replace(/https?:\/\/[^\s<>"']+/g, address => {
    try { const url = new URL(address); return url.search ? `${url.origin}${url.pathname}?[REDACTED]` : address; } catch { return "[REDACTED_URL]"; }
  }).replace(/\bBearer\s+[^\s,"']+/gi, "Bearer [REDACTED]")
    .replace(/\bAKID[A-Za-z0-9]+/g, "[REDACTED]")
    .replace(/((?:password|secretKey|secretId|access_token|refresh_token|q-signature|token)\s*[=:]\s*)[^\s,;&"']+/gi, "$1[REDACTED]")
    .replace(/\b\d{17}[\dXx]\b/g, "[REDACTED_ID]")
    .replace(/\b(1[3-9]\d{2})\d{4}(\d{4})\b/g, "$1****$2")
    .slice(0, 32768);
}
export function safeError(error: unknown, secrets: string[] = [], depth = 0): Record<string, unknown> {
  if (depth > 4) return {message: "[CAUSE_DEPTH_LIMIT]"};
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {message: String(error)};
  const result: Record<string, unknown> = {type: String(value.name || value.type || "Error"), message: safeText(String(value.message || "Unknown error"), secrets)};
  if (typeof value.stack === "string") result.stack = safeText(value.stack, secrets);
  if (typeof value.code === "string") result.code = safeText(value.code, secrets);
  if (typeof value.statusCode === "number") result.statusCode = value.statusCode;
  if (value.cause) result.cause = safeError(value.cause, secrets, depth + 1);
  return result;
}
export function safeLog(value: unknown, secrets: string[] = [], depth = 0): unknown {
  if (typeof value === "string") return safeText(value, secrets);
  if (value instanceof Error) return safeError(value, secrets);
  if (!value || typeof value !== "object") return value;
  if (depth > 6) return "[DEPTH_LIMIT]";
  if (Array.isArray(value)) return value.slice(0, 100).map(item => safeLog(item, secrets, depth + 1));
  return Object.fromEntries(Object.entries(value).slice(0, 100).map(([key, content]) => [key,
    /^(authorization|x-selection-access|cookie|set-cookie|password|token|secretid|secretkey|access_token|refresh_token|policy|q-ak|q-signature)$/i.test(key)
      ? "[REDACTED]" : safeLog(content, secrets, depth + 1)]));
}
