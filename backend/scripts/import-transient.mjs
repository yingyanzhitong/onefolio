import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createClient } from "redis";
import { stateKey } from "../.tmp/node/redis-store.mjs";
import { verifyPublishedObject } from "../.tmp/node/cos.mjs";

// Run only against a frozen snapshot. An isolated namespace is required for dry runs.
export async function importTransient(
  snapshot,
  client,
  { namespace, env, stamp = Math.floor(Date.now() / 1000) },
) {
  if (!namespace) throw new Error("MIGRATION_NAMESPACE_REQUIRED");
  const counts = {
    accessCodes: 0,
    loginRates: 0,
    desktopTickets: 0,
    feedbackImages: 0,
  };
  const { tables } = snapshot;
  const set = async (purpose, id, value, expiry) => {
    const ttl = expiry - stamp;
    if (ttl <= 0) return false;
    await client.set(stateKey(purpose, id, namespace), JSON.stringify(value), {
      EX: ttl,
      NX: true,
    });
    return true;
  };
  const accounts = new Map(tables.tenants.map((row) => [row.id, row]));
  for (const row of tables.access_codes || [])
    if (!row.used_at && accounts.has(row.tenant_id)) {
      if (
        await set(
          "access-code",
          row.code_hash,
          {
            tenant_id: row.tenant_id,
            auth_version: 1,
            expires_at: row.expires_at,
          },
          row.expires_at,
        )
      )
        counts.accessCodes++;
    }
  for (const row of tables.auth_attempts || []) {
    const window = row.key.startsWith("desktop-wechat:") ? 60 : 300,
      ttl = row.window_start + window - stamp;
    if (ttl <= 0) continue;
    await client.set(
      stateKey("rate", row.key, namespace),
      String(row.attempts),
      { EX: ttl, NX: true },
    );
    counts.loginRates++;
  }
  for (const row of tables.desktop_wechat_logins || []) {
    if (
      await set(
        "desktop-login",
        row.id,
        {
          id: row.id,
          poll_hash: row.poll_hash,
          nonce: row.nonce,
          status: row.status,
          tenant_id: row.tenant_id,
          auth_version: row.tenant_id ? 1 : null,
          expires_at: row.expires_at,
          session_expires_at: row.session_expires_at || undefined,
        },
        row.expires_at,
      )
    )
      counts.desktopTickets++;
  }
  const indexes = new Map();
  for (const source of tables.feedback_uploads || []) {
    if (
      source.deleted_at ||
      source.feedback_id ||
      source.status === "expired" ||
      source.expires_at <= stamp
    )
      continue;
    const { staging_deleted_at, deleted_at, ...row } = source;
    if (row.status === "complete") {
      if (!env) throw new Error("COS_CONFIGURATION_REQUIRED_FOR_FEEDBACK");
      const object = await verifyPublishedObject(env, row);
      if (!object) throw new Error("MIGRATION_FEEDBACK_OBJECT_MISSING");
      row.etag = object.etag;
    }
    if (
      await set(
        "feedback-upload",
        row.tenant_id + ":" + row.id,
        row,
        row.expires_at,
      )
    )
      counts.feedbackImages++;
    await set(
      "feedback-request",
      row.tenant_id + ":" + row.request_key,
      row.id,
      row.expires_at,
    );
    const index = indexes.get(row.tenant_id) || {
      ids: [],
      expiry: row.expires_at,
    };
    index.ids.push(row.id);
    index.expiry = Math.max(index.expiry, row.expires_at);
    indexes.set(row.tenant_id, index);
  }
  for (const [tenant, index] of indexes)
    await set("feedback-index", tenant, index.ids, index.expiry);
  // The old sliding window was derived from uploaded rows. Retain its timestamps.
  for (const tenant of accounts.keys()) {
    const recent = (tables.feedback_uploads || []).filter(
      (row) => row.tenant_id === tenant && row.created_at > stamp - 3600,
    );
    if (!recent.length) continue;
    const key = stateKey("rate", "feedback-upload:" + tenant, namespace);
    await client.zAdd(
      key,
      recent.map((row) => ({ score: row.created_at * 1000, value: row.id })),
    );
    await client.expire(key, 3600);
  }
  return { namespace, counts, sourceSha256: snapshot.audit.sourceSha256 };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [input, report] = process.argv.slice(2);
  if (!input || !report) throw new Error("需要输入与报告路径");
  const password = (
    await readFile(
      process.env.REDIS_STATE_PASSWORD_FILE || "/run/secrets/redis_state",
      "utf8",
    )
  ).trim();
  const client = createClient({
    socket: {
      host: process.env.REDIS_STATE_HOST || "redis-state",
      port: Number(process.env.REDIS_STATE_PORT || 6379),
    },
    password,
  });
  client.on("error", () => {});
  await client.connect();
  try {
    const result = await importTransient(
      JSON.parse(await readFile(input, "utf8")),
      client,
      { namespace: process.env.REDIS_NAMESPACE, env: { ...process.env } },
    );
    await writeFile(report, JSON.stringify(result, null, 2), { mode: 0o600 });
    console.log("有效临时状态及剩余期限已迁移");
  } finally {
    client.destroy();
  }
}
