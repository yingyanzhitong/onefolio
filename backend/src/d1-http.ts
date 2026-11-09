import type { Database, Statement } from "./database";
import {createHash} from "node:crypto";
import type {Observation} from "./observation";

class HttpStatement implements Statement {
  constructor(readonly db: HttpDatabase, readonly sql: string, readonly params: unknown[] = []) {}
  bind(...params: unknown[]) { return new HttpStatement(this.db, this.sql, params); }
  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> { return (await this.db.batch<T>([this]))[0]; }
  run<T = Record<string, unknown>>(): Promise<D1Result<T>> { return this.all<T>(); }
  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const row = (await this.all<Record<string, unknown>>()).results[0];
    if (!row) return null;
    if (column !== undefined && !(column in row)) throw new Error("D1_COLUMN_NOT_FOUND");
    return (column === undefined ? row : row[column]) as T;
  }
}

export class HttpDatabase implements Database {
  constructor(readonly url: string, private readonly token: string, private readonly transport: typeof fetch = fetch, private readonly observation?: Observation) {
    if (!/^https:\/\//.test(url) && !/^http:\/\/127\.0\.0\.1:\d+\//.test(url)) throw new Error("D1_GATEWAY_HTTPS_REQUIRED");
    if (token.length < 32) throw new Error("D1_GATEWAY_TOKEN_REQUIRED");
  }
  prepare(sql: string) { return new HttpStatement(this, sql); }
  withObservation(observation: Observation) { return new HttpDatabase(this.url, this.token, this.transport, observation); }
  async batch<T = Record<string, unknown>>(statements: Statement[]): Promise<D1Result<T>[]> {
    if (!statements.length) return [];
    const queries = statements.map(statement => {
      if (!(statement instanceof HttpStatement) || statement.db !== this) throw new Error("D1_FOREIGN_STATEMENT");
      return {sql: statement.sql, params: statement.params};
    });
    // Do not automatically retry writes: a timed-out response may already have committed.
    const started = performance.now();
    const fields = {dependency: "d1_gateway", operation: "batch", batchSize: queries.length,
      queryIds: queries.map(query => createHash("sha256").update(query.sql).digest("hex").slice(0, 16))};
    let response: Response | undefined;
    try {
    response = await this.transport(this.url, {
      method: "POST", headers: {authorization: `Bearer ${this.token}`, "content-type": "application/json",
        ...(this.observation ? {"x-request-id": this.observation.requestId, "x-onefolio-instance": this.observation.instanceId, "x-onefolio-version": this.observation.version} : {})},
      body: JSON.stringify({statements: queries}), signal: AbortSignal.timeout(15000), redirect: "error",
    });
    const data = await response.json() as {results?: D1Result<T>[]; error?: string; diagnostic?: Record<string, unknown>};
    if (!response.ok || !data.results || data.results.length !== statements.length || data.results.some(row => !row.success)) {
      const cause = data.diagnostic ? Object.assign(new Error(String(data.diagnostic.message)), data.diagnostic) : undefined;
      throw new Error(data.error || "D1_GATEWAY_UNAVAILABLE", {cause});
    }
    this.observation?.emit("info", "dependency.d1.completed", {...fields, durationMs: Math.round(performance.now()-started),
      dbDurationMs: data.results.reduce((sum, item) => sum + Number(item.meta.duration || 0), 0), statusCode: response.status,
      gatewayRequestId: response.headers.get("x-request-id"), cloudflareRay: response.headers.get("cf-ray")});
    return data.results;
    } catch (error) {
      this.observation?.emit("error", "dependency.d1.failed", {...fields, durationMs: Math.round(performance.now()-started),
        statusCode: response?.status, errorCode: error instanceof Error ? error.message : "D1_GATEWAY_UNAVAILABLE", err: error});
      throw error;
    }
  }
}
