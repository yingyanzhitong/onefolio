import { createHash } from "node:crypto";
import { Pool, types, type PoolClient, type PoolConfig } from "pg";
import type { Database, DatabaseResult, Statement } from "./database";
import type { Observation } from "./observation";
import { postgresParameters } from "./postgres-parameters";

// Keep epoch timestamps, counters and byte quotas compatible with the JSON API.
// Refuse integers that JavaScript would silently round.
const pgTypes = {
  getTypeParser(oid: number, format?: string) {
    if (oid === types.builtins.INT8)
      return (value: string) => {
        const result = Number(value);
        if (!Number.isSafeInteger(result))
          throw new RangeError("PG_INTEGER_OUT_OF_RANGE");
        return result;
      };
    return types.getTypeParser(oid, format as "text");
  },
};
function connectionFailure(error: unknown) {
  const value = error as { code?: string; message?: string };
  return (
    (!!value?.code &&
      (value.code.startsWith("08") ||
        [
          "57P01",
          "57P02",
          "57P03",
          "ECONNRESET",
          "ECONNREFUSED",
          "ETIMEDOUT",
          "EPIPE",
        ].includes(value.code))) ||
    value?.message === "Query read timeout" ||
    value?.message === "Connection terminated unexpectedly"
  );
}

class PostgresStatement implements Statement {
  constructor(
    readonly db: PostgresDatabase,
    readonly sql: string,
    readonly params: unknown[] = [],
  ) {}
  bind(...params: unknown[]) {
    return new PostgresStatement(this.db, this.sql, params);
  }
  async all<T = Record<string, unknown>>(): Promise<DatabaseResult<T>> {
    return (await this.db.batch<T>([this]))[0];
  }
  run<T = Record<string, unknown>>(): Promise<DatabaseResult<T>> {
    return this.all<T>();
  }
  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const row = (await this.all<Record<string, unknown>>()).results[0];
    if (!row) return null;
    if (column !== undefined && !(column in row))
      throw new Error("DB_COLUMN_NOT_FOUND");
    return (column === undefined ? row : row[column]) as T;
  }
}

export interface PostgresOptions {
  primary: PoolConfig;
  replica?: PoolConfig;
  observation?: Observation;
}

export class PostgresDatabase implements Database {
  private readonly primary: Pool;
  private readonly replica?: Pool;
  private readonly observation?: Observation;
  private readonly client?: PoolClient;
  private readonly ownsPools: boolean;

  constructor(
    options: PostgresOptions,
    shared?: { primary: Pool; replica?: Pool; client?: PoolClient },
  ) {
    this.primary =
      shared?.primary ||
      new Pool({
        max: 4,
        connectionTimeoutMillis: 3000,
        idleTimeoutMillis: 30000,
        statement_timeout: 10000,
        query_timeout: 12000,
        idle_in_transaction_session_timeout: 15000,
        types: pgTypes,
        ...options.primary,
      });
    this.replica = shared
      ? shared.replica
      : options.replica &&
        new Pool({
          max: 2,
          connectionTimeoutMillis: 1500,
          idleTimeoutMillis: 30000,
          statement_timeout: 1500,
          query_timeout: 2000,
          types: pgTypes,
          ...options.replica,
        });
    this.observation = options.observation;
    this.client = shared?.client;
    this.ownsPools = !shared;
    if (this.ownsPools) {
      this.primary.on("error", (error) =>
        this.observation?.emit("error", "postgres.pool.failed", {
          role: "primary",
          err: error,
        }),
      );
      this.replica?.on("error", (error) =>
        this.observation?.emit("error", "postgres.pool.failed", {
          role: "replica",
          err: error,
        }),
      );
    }
  }

  prepare(sql: string) {
    return new PostgresStatement(this, postgresParameters(sql));
  }
  get inTransaction() {
    return !!this.client;
  }
  withObservation(observation: Observation) {
    return new PostgresDatabase(
      { primary: {}, observation },
      { primary: this.primary, replica: this.replica, client: this.client },
    );
  }

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<DatabaseResult<T>> {
    const started = performance.now();
    const queryId = createHash("sha256").update(sql).digest("hex").slice(0, 16);
    try {
      const result = await (this.client || this.primary).query(sql, params);
      const duration = performance.now() - started;
      this.observation?.emit("info", "postgres.query.completed", {
        queryId,
        durationMs: Math.round(duration),
        rows: result.rowCount,
        poolWaiting: this.primary.waitingCount,
        transaction: !!this.client,
      });
      return {
        success: true,
        results: result.rows as T[],
        meta: {
          changes: result.command === "SELECT" ? 0 : result.rowCount || 0,
          duration,
        },
      };
    } catch (error) {
      this.observation?.emit("error", "postgres.query.failed", {
        queryId,
        durationMs: Math.round(performance.now() - started),
        err: error,
      });
      throw error;
    }
  }

  async transaction<T>(
    operation: (db: PostgresDatabase) => Promise<T>,
    options: { readOnly?: boolean; repeatableRead?: boolean } = {},
  ): Promise<T> {
    if (this.client) throw new Error("PG_NESTED_TRANSACTION");
    const started = performance.now(),
      client = await this.primary.connect();
    this.observation?.emit("info", "postgres.connection.acquired", {
      waitMs: Math.round(performance.now() - started),
      poolWaiting: this.primary.waitingCount,
    });
    let releaseError: Error | undefined;
    try {
      await client.query(
        `BEGIN${options.repeatableRead ? " ISOLATION LEVEL REPEATABLE READ" : ""}${options.readOnly ? " READ ONLY" : ""}`,
      );
      const db = new PostgresDatabase(
        { primary: {}, observation: this.observation },
        { primary: this.primary, replica: this.replica, client },
      );
      const result = await operation(db);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      if (connectionFailure(error))
        releaseError =
          error instanceof Error ? error : new Error("PG_CONNECTION_FAILED");
      else
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          releaseError =
            rollbackError instanceof Error
              ? rollbackError
              : new Error("PG_ROLLBACK_FAILED");
          this.observation?.emit("error", "postgres.rollback.failed", {
            err: rollbackError,
          });
        }
      throw error;
    } finally {
      client.release(releaseError);
    }
  }

  async batch<T = Record<string, unknown>>(
    statements: Statement[],
  ): Promise<DatabaseResult<T>[]> {
    const queries = statements.map((statement) => {
      if (
        !(statement instanceof PostgresStatement) ||
        statement.db.primary !== this.primary ||
        (statement.db.client && statement.db.client !== this.client)
      )
        throw new Error("PG_FOREIGN_STATEMENT");
      return statement;
    });
    const execute = async (db: PostgresDatabase) => {
      const results: DatabaseResult<T>[] = [];
      for (const statement of queries)
        results.push(await db.query<T>(statement.sql, statement.params));
      return results;
    };
    if (!queries.length) return [];
    return this.client || queries.length === 1
      ? execute(this)
      : this.transaction(execute);
  }

  // Callers choose only non-sensitive reads. A primary WAL position fences stale
  // content, including deleted/private works, before any replica query executes.
  async readReplica<T>(
    operation: (db: PostgresDatabase) => Promise<T>,
  ): Promise<T> {
    if (!this.replica || this.client) return operation(this);
    const position = await this.query<{ lsn: string }>(
      "SELECT pg_current_wal_lsn()::text lsn",
    );
    let client: PoolClient | undefined;
    let began = false;
    try {
      client = await this.replica.connect();
      const health = await client.query<{
        recovery: boolean;
        distance: number;
      }>(
        "SELECT pg_is_in_recovery() recovery, pg_wal_lsn_diff($1::pg_lsn,pg_last_wal_replay_lsn()) distance",
        [position.results[0].lsn],
      );
      const row = health.rows[0];
      if (!row.recovery || row.distance === null || Number(row.distance) > 0) {
        this.observation?.emit("info", "postgres.replica.fallback", {
          reason: "replay_fence",
          lagBytes: row.distance,
        });
      } else {
        await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        began = true;
        const result = await operation(
          new PostgresDatabase(
            { primary: {}, observation: this.observation },
            { primary: this.primary, replica: this.replica, client },
          ),
        );
        await client.query("COMMIT");
        return result;
      }
    } catch (error) {
      if (connectionFailure(error)) {
        client?.release(
          error instanceof Error ? error : new Error("PG_REPLICA_UNAVAILABLE"),
        );
        client = undefined;
      }
      if (began) {
        if (client)
          try {
            await client.query("ROLLBACK");
          } catch {
            client.release(true);
            client = undefined;
          }
        if (!connectionFailure(error)) throw error;
      }
      this.observation?.emit("warn", "postgres.replica.fallback", {
        reason: "unavailable",
        err: error,
      });
    } finally {
      client?.release();
    }
    return operation(this);
  }

  async withJobLock<T>(name: string, operation: () => Promise<T>) {
    const client = await this.primary.connect();
    let acquired = false,
      broken = false;
    try {
      acquired = (
        await client.query<{ locked: boolean }>(
          "SELECT pg_try_advisory_lock(hashtextextended($1,0)) locked",
          [name],
        )
      ).rows[0].locked;
      return acquired ? await operation() : undefined;
    } finally {
      if (acquired)
        await client
          .query("SELECT pg_advisory_unlock(hashtextextended($1,0))", [name])
          .catch(() => {
            broken = true;
          });
      client.release(broken);
    }
  }

  async close() {
    if (!this.ownsPools) return;
    await Promise.all([this.primary.end(), this.replica?.end()]);
  }
}
