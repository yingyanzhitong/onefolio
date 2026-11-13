export interface RequestDiagnostic {
  time: number;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  requestId: string;
}
export interface RuntimeDiagnostic {time: number; message: string;}
const requests: RequestDiagnostic[] = [];
const errors: RuntimeDiagnostic[] = [];
let accountId = "";

export function setDiagnosticAccount(value: string) {
  if (value === accountId) return;
  accountId = value;
  requests.length = 0;
  errors.length = 0;
}

export function recordRequest(entry: RequestDiagnostic) {
  requests.push({...entry, path: entry.path.split("?")[0].replace(/(\/public\/selections\/)[^/]+/, "$1:shareKey").replace(/\b[a-f0-9]{64}\b/gi, ":token").slice(0, 180),
    requestId: /^[a-f0-9]{32}$/.test(entry.requestId) ? entry.requestId : "",
    durationMs: Math.min(3_600_000, Math.max(0, entry.durationMs))});
  if (requests.length > 20) requests.shift();
}
export function recordRuntimeError(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "未处理的程序错误";
  errors.push({time: Date.now(), message: message.replace(/https?:\/\/[^\s<>"']+/g, "[REDACTED_URL]")
    .replace(/\bBearer\s+[^\s,"']+/gi, "Bearer [REDACTED]")
    .replace(/((?:authorization|cookie|password|secretKey|secretId|access_token|refresh_token|token)["']?\s*[=:]\s*["']?)[^\s,;&"'}]+/gi, "$1[REDACTED]")
    .replace(/\b[a-f0-9]{32,}\b/gi, "[REDACTED]")
    .replace(/\b1[3-9]\d{9}\b/g, "[REDACTED_PHONE]").slice(0, 240)});
  if (errors.length > 5) errors.shift();
}
export function diagnosticHistory() {
  return {requests: requests.map(entry => ({...entry})), errors: errors.map(entry => ({...entry}))};
}
