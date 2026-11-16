import { readFile } from "node:fs/promises";
import { randomBytes, createHash } from "node:crypto";
import { Writable } from "node:stream";
import { Pool } from "pg";
import { createClient } from "redis";
import { PostgresDatabase } from "../.tmp/node/postgres.mjs";
import { RedisStore } from "../.tmp/node/redis-store.mjs";
import { createApiServer } from "../.tmp/node/server.mjs";
import { seedHome } from "./native-model.mjs";
import { migratePostgres } from "../scripts/migrate-postgres.mjs";
export const hash = (value) => createHash("sha256").update(value).digest("hex");
export function nativeHome(id) {
  return {
    id,
    name: "测试工作室",
    synopsis: "",
    logo: "",
    covers: [],
    coverVideo: "",
    videoUrl: "",
    phone: "",
    wechat: "",
    qrCode: "",
    address: "",
    latitude: null,
    longitude: null,
    templateId: 2,
    categories: [],
    works: [],
    services: [],
    showWorkNames: true,
    workTitle: "作品展示",
    serviceTitle: "服务套餐",
    memberStatus: 2,
  };
}
export async function nativeContext({
  seed = true,
  home = nativeHome,
  plan = "advanced",
  quota = 40 * 1024 ** 3,
  configured = false,
  releaseTenants = "",
  transport,
  schemaName,
  persistent = false,
  poolMax = 2,
  connectionTimeoutMillis = 3000,
} = {}) {
  if (!process.env.PG_TEST_CONFIG) throw new Error("PG_TEST_CONFIG_REQUIRED");
  const secret = JSON.parse(await readFile(process.env.PG_TEST_CONFIG, "utf8")),
    schema = schemaName || `api_${randomBytes(8).toString("hex")}`,
    namespace = "qa:" + schema;
  if (!/^[a-z][a-z0-9_]{1,60}$/.test(schema))
    throw new Error("INVALID_QA_SCHEMA");
  const config = {
    host: secret.pg_host || "127.0.0.1",
    port: secret.pg_port || 15432,
    database: "folio_shadow",
    user: "folio_admin",
    password: secret.pg_admin,
    max: 1,
  };
  const admin = new Pool(config);
  await admin.query(
    `CREATE SCHEMA ${persistent ? "IF NOT EXISTS " : ""}${schema}`,
  );
  const owner = new Pool({ ...config, options: `-c search_path=${schema}` });
  await migratePostgres(owner);
  await owner.query(
    `GRANT USAGE,CREATE ON SCHEMA ${schema} TO folio_app; GRANT SELECT,INSERT,UPDATE,DELETE,TRIGGER ON ALL TABLES IN SCHEMA ${schema} TO folio_app; GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA ${schema} TO folio_app`,
  );
  const db = new PostgresDatabase({
    primary: {
      ...config,
      user: "folio_app",
      password: secret.pg_app,
      max: poolMax,
      connectionTimeoutMillis,
      options: `-c search_path=${schema}`,
    },
  });
  const stateConfig = {
    socket: {
      host: secret.redis_state_host || "127.0.0.1",
      port: secret.redis_state_port || 16379,
    },
    password: secret.redis_state,
  };
  const cacheConfig = {
    socket: {
      host: secret.redis_cache_host || "127.0.0.1",
      port: secret.redis_cache_port || 16380,
    },
    password: secret.redis_cache,
  };
  const state = new RedisStore(stateConfig, "state", undefined, namespace),
    cache = new RedisStore(cacheConfig, "cache", undefined, namespace);
  const redisState = createClient(stateConfig),
    redisCache = createClient(cacheConfig);
  redisState.on("error", () => {});
  redisCache.on("error", () => {});
  await Promise.all([
    state.connect(),
    cache.connect(),
    redisState.connect(),
    redisCache.connect(),
  ]);
  let server;
  const shutdown = new AbortController();
  const tokens = { a: "a".repeat(64), b: "b".repeat(64) };
  try {
    if (seed)
      for (const id of ["a", "b"]) {
        await seedHome(db, id, home(id), {
          plan,
          quota_bytes: quota,
          published: 1,
        });
        await db
          .prepare(
            "INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)",
          )
          .bind(hash(tokens[id]), id, Math.floor(Date.now() / 1000) + 86400)
          .run();
      }
  } catch (error) {
    await dispose();
    throw error;
  }
  const outbound = transport
    ? async (url, options = {}) => {
        const signal = AbortSignal.any([
          ...(options.signal ? [options.signal] : []),
          shutdown.signal,
        ]);
        let abort;
        try {
          return await Promise.race([
            transport(url, { ...options, signal }),
            new Promise((_, reject) => {
              abort = () => reject(signal.reason);
              if (signal.aborted) abort();
              else signal.addEventListener("abort", abort, { once: true });
            }),
          ]);
        } finally {
          if (abort) signal.removeEventListener("abort", abort);
        }
      }
    : undefined;
  const env = {
    DB: db,
    STATE: state,
    CACHE: cache,
    APP_ENV: "test",
    API_VERSION: "native-test",
    DEFAULT_HOME_ID: "a",
    COS_BUCKET: configured ? "yingji-test-1234567890" : "",
    COS_REGION: "ap-shanghai",
    CDN_BASE_URL: "https://media.example.com",
    COS_SECRET_ID: configured ? "test-id" : "",
    COS_SECRET_KEY: configured ? "test-secret" : "",
    COS_FETCH: outbound,
    MEDIA_RELEASE_TENANTS: releaseTenants,
  };
  const logs = [];
  server = createApiServer(env, {
    instanceId: schema,
    cdnConfigured: true,
    trustProxy: true,
    logDestination: new Writable({
      write(chunk, _encoding, callback) {
        logs.push(chunk.toString());
        callback();
      },
    }),
  });
  async function dispatchFetch(url, options = {}) {
    const headers = Object.fromEntries(new Headers(options.headers));
    headers["x-real-ip"] = schema;
    const response = await server.inject({
      method: options.method || "GET",
      url: new URL(url).pathname + new URL(url).search,
      headers,
      ...(options.body !== undefined ? { payload: options.body } : {}),
    });
    return new Response(
      response.statusCode === 204 ? null : response.rawPayload,
      {
        status: response.statusCode,
        headers: Object.fromEntries(
          Object.entries(response.headers).map(([key, value]) => [
            key,
            String(value),
          ]),
        ),
      },
    );
  }
  async function dispose() {
    shutdown.abort(new Error("TEST_CONTEXT_CLOSED"));
    await server?.close();
    await db.close();
    await state.close();
    await cache.close();
    for (const client of [redisState, redisCache]) {
      for await (const keys of client.scanIterator({
        MATCH: namespace + ":*",
        COUNT: 100,
      }))
        if (keys.length) await client.unlink(keys);
      client.destroy();
    }
    await owner.end();
    if (!persistent) await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
  return {
    db,
    state,
    cache,
    env,
    owner,
    logs,
    tokens,
    token: tokens.a,
    server,
    namespace,
    ip: schema,
    redisState,
    redisCache,
    runtime: { dispatchFetch, dispose },
    dispatchFetch,
    dispose,
    async request(
      path,
      { method = "GET", data, tenant = "a", token = tokens[tenant] } = {},
    ) {
      return dispatchFetch("https://api.example.com" + path, {
        method,
        headers: {
          ...(token ? { authorization: "Bearer " + token } : {}),
          ...(data !== undefined ? { "content-type": "application/json" } : {}),
        },
        ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
      });
    },
  };
}
