import { readFile } from "node:fs/promises";
import { PostgresDatabase } from "./postgres";
import { RedisStore } from "./redis-store";
import type { Env } from "./types";

export async function createRuntime(
  variables: NodeJS.ProcessEnv = process.env,
) {
  const required = (name: string) => {
    const value = variables[name];
    if (!value) throw new Error(`${name}_REQUIRED`);
    return value;
  };
  const secret = async (name: string, fallback: string) =>
    variables[name] ||
    (await readFile(variables[`${name}_FILE`] || fallback, "utf8")).trim();
  const bucket = required("COS_BUCKET"),
    region = required("COS_REGION");
  const [appPassword, readPassword, statePassword, cachePassword] =
    await Promise.all([
      secret("PGPASSWORD", "/run/secrets/pg_app"),
      secret("PGREAD_PASSWORD", "/run/secrets/pg_read"),
      secret("REDIS_STATE_PASSWORD", "/run/secrets/redis_state"),
      secret("REDIS_CACHE_PASSWORD", "/run/secrets/redis_cache"),
    ]);
  const ssl = variables.PGSSL_ROOT_CERT_FILE
    ? {
        rejectUnauthorized: true,
        ca: await readFile(variables.PGSSL_ROOT_CERT_FILE, "utf8"),
      }
    : undefined;
  const DB = new PostgresDatabase({
    primary: {
      host: variables.PGHOST || "postgres-primary",
      port: Number(variables.PGPORT || 5432),
      user: variables.PGUSER || "folio_app",
      password: appPassword,
      database: variables.PGDATABASE || "folio",
      max: Number(variables.PGPOOL_MAX || 4),
      ssl,
    },
    replica: {
      host: variables.PGREPLICA_HOST || "postgres-replica",
      port: Number(variables.PGREPLICA_PORT || 5432),
      user: "folio_read",
      password: readPassword,
      database: variables.PGDATABASE || "folio",
      max: 2,
      ssl,
    },
  });
  const STATE = new RedisStore(
    {
      socket: {
        host: variables.REDIS_STATE_HOST || "redis-state",
        port: Number(variables.REDIS_STATE_PORT || 6379),
      },
      password: statePassword,
    },
    "state",
  );
  const CACHE = new RedisStore(
    {
      socket: {
        host: variables.REDIS_CACHE_HOST || "redis-cache",
        port: Number(variables.REDIS_CACHE_PORT || 6379),
      },
      password: cachePassword,
    },
    "cache",
  );
  const close = async () => {
    await Promise.all([DB.close(), STATE.close(), CACHE.close()]);
  };
  try {
    const role = (
      await DB.query<{ recovery: boolean; readonly: string }>(
        "SELECT pg_is_in_recovery() recovery,current_setting('transaction_read_only') readonly",
      )
    ).results[0];
    if (role.recovery || role.readonly !== "off")
      throw new Error("PG_PRIMARY_WRITABLE_REQUIRED");
    await Promise.all([
      DB.query(
        "SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1",
      ),
      STATE.connect(),
      CACHE.connect().catch(() => {}),
    ]);
  } catch (error) {
    await close();
    throw error;
  }
  const cdn = variables.CDN_BASE_URL || "";
  if (cdn && !/^[a-zA-Z0-9]{6,32}$/.test(variables.CDN_AUTH_KEY || "")) throw new Error("CDN_AUTH_KEY_REQUIRED");
  const env: Env = {
    DB,
    STATE,
    CACHE,
    APP_ENV: variables.APP_ENV || "production",
    API_VERSION: variables.API_VERSION,
    DESKTOP_ORIGINS: variables.DESKTOP_ORIGINS,
    WEB_APP_URL: variables.WEB_APP_URL,
    DEFAULT_HOME_ID: variables.DEFAULT_HOME_ID || "demo",
    COS_BUCKET: bucket,
    COS_REGION: region,
    CLOUD_SECRET_ID: variables.CLOUD_SECRET_ID,
    CLOUD_SECRET_KEY: variables.CLOUD_SECRET_KEY,
    COS_SECRET_ID: variables.COS_SECRET_ID,
    COS_SECRET_KEY: variables.COS_SECRET_KEY,
    CDN_BASE_URL:
      cdn ||
      `https://${variables.COS_BUCKET}.cos.${variables.COS_REGION}.myqcloud.com`,
    CDN_AUTH_KEY: variables.CDN_AUTH_KEY,
    WECHAT_APP_ID: variables.WECHAT_APP_ID,
    WECHAT_APP_SECRET: variables.WECHAT_APP_SECRET,
    WECHAT_VIRTUAL_OFFER_ID: variables.WECHAT_VIRTUAL_OFFER_ID,
    WECHAT_VIRTUAL_APP_KEY: variables.WECHAT_VIRTUAL_APP_KEY,
    WECHAT_VIRTUAL_ENV: variables.WECHAT_VIRTUAL_ENV,
    WECHAT_REMINDER_TEMPLATES: variables.WECHAT_REMINDER_TEMPLATES,
    WECHAT_CODE_ENV: variables.WECHAT_CODE_ENV as Env["WECHAT_CODE_ENV"],
    MEDIA_RELEASE_TENANTS: variables.MEDIA_RELEASE_TENANTS,
  };
  return {
    env,
    close,
    cdnConfigured: !!cdn,
    secrets: [appPassword, readPassword, statePassword, cachePassword, variables.CDN_AUTH_KEY || "", variables.WECHAT_VIRTUAL_APP_KEY || ""],
  };
}
