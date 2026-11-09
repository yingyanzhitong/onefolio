import {safeError} from "./observation";
import {APP_NAME_EN} from "../../src/config/brand";
interface GatewayEnv { DB: D1Database; D1_GATEWAY_TOKEN: string; API_VERSION?: string; }
function authorized(actual: string, expected: string) {
  if (!expected || expected.length < 32 || actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
export default {
  async fetch(request: Request, env: GatewayEnv): Promise<Response> {
    const started = performance.now(), incoming = request.headers.get("x-request-id") || "";
    const requestId = /^[a-f0-9]{32}$/.test(incoming) ? incoming : crypto.randomUUID().replaceAll("-", "");
    let dbDurationMs = 0;
    const log = (level: number, event: string, fields: Record<string, unknown> = {}) => console.log(JSON.stringify({
      ...fields, level, time: new Date().toISOString(), service: `${APP_NAME_EN}-db-gateway`, instanceId: "db-gateway",
      version: env.API_VERSION || "0.4.0", requestId, event,
    }));
    const reply = (body: unknown, status = 200) => {
      log(status >= 500 ? 50 : status >= 400 ? 40 : 30, "gateway.request.completed", {statusCode: status, durationMs: Math.round(performance.now()-started), dbDurationMs});
      return Response.json(body, {status, headers: {"cache-control": "no-store", "x-request-id": requestId,
        "x-d1-duration-ms": String(dbDurationMs), "x-onefolio-version": env.API_VERSION || "0.4.0"}});
    };
    if (!authorized(request.headers.get("authorization") || "", `Bearer ${env.D1_GATEWAY_TOKEN || ""}`))
      return reply({error: "UNAUTHORIZED"}, 401);
    if (request.method !== "POST" || new URL(request.url).pathname !== "/query") return reply({error: "NOT_FOUND"}, 404);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({error: "JSON_REQUIRED"}, 415);
    try {
      const chunks: Uint8Array[] = []; let size = 0;
      const reader = request.body?.getReader();
      if (reader) for (;;) {
        const {value, done} = await reader.read(); if (done) break;
        size += value.length;
        if (size > 262144) { await reader.cancel(); return reply({error: "BODY_TOO_LARGE"}, 413); }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      const data = JSON.parse(new TextDecoder().decode(bytes)) as {statements?: unknown};
      if (!Array.isArray(data.statements) || !data.statements.length || data.statements.length > 64) return reply({error: "INVALID_BATCH"}, 400);
      const queries: D1PreparedStatement[] = [];
      for (const item of data.statements) {
        if (!item || typeof item.sql !== "string" || item.sql.length > 32768 || !/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH)\b/i.test(item.sql)
          || !Array.isArray(item.params) || item.params.length > 100 || item.params.some((p: unknown) => p !== null && typeof p !== "string" && !(typeof p === "number" && Number.isFinite(p))))
          return reply({error: "INVALID_STATEMENT"}, 400);
        queries.push(env.DB.prepare(item.sql).bind(...item.params));
      }
      // D1 batch is one atomic transaction, including mixed reads and writes.
      const results = await env.DB.batch(queries);
      dbDurationMs = results.reduce((sum, item) => sum + Number(item.meta.duration || 0), 0);
      return reply({results});
    } catch (error) {
      const message = String(error);
      const code = message.includes("QUOTA_EXCEEDED") || message.includes("CHECK constraint") ? "QUOTA_EXCEEDED" : "D1_QUERY_FAILED";
      const diagnostic = safeError(error, [env.D1_GATEWAY_TOKEN]);
      log(50, "gateway.query.failed", {errorCode: code, err: diagnostic});
      return reply({error: code, diagnostic}, 502);
    }
  },
};
