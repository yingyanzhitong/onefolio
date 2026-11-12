import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { Pool } from "pg";
import {
  encodeHome,
  decodeHome,
  attachUploadReferences,
} from "../.tmp/node/domain-codec.mjs";
import {
  desktopEntities,
  encodeDesktopEntity,
} from "../.tmp/node/desktop-entities.mjs";
import { createHash } from "node:crypto";
import { migratePostgres } from "./migrate-postgres.mjs";

const retained = [
  "uploads",
  "media_deletions",
  "desktop_commits",
  "work_access",
  "visitors",
  "visitor_events",
  "visitor_accounts",
  "visitor_settings",
  "visitor_blocks",
  "resource_likes",
  "likes_shares",
  "storage_expansion_requests",
  "selection_links",
  "selection_access",
  "selection_submissions",
  "referral_codes",
  "referrals",
  "referral_purchases",
  "referral_rewards",
  "example_categories",
  "example_entries",
  "legal_documents",
];
function timestamp(value) {
  if (!value) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error("INVALID_LEGACY_TIMESTAMP");
  return Math.floor(parsed / 1000);
}
function oneIdentity(rows, name) {
  if (rows.length > 1) throw new Error(`IDENTITY_CONFLICT ${name}`);
  return rows[0];
}

export function convertLegacy(snapshot, stamp = Math.floor(Date.now() / 1000)) {
  const { tables: source } = snapshot;
  const target = Object.fromEntries(
    retained.map((name) => [name, structuredClone(source[name] || [])]),
  );
  for (const name of [
    "tenants",
    "sessions",
    "home_settings",
    "works",
    "work_media",
    "work_category_links",
    "service_packages",
    "customers",
    "customer_ledger",
    "schedules",
    "bookings",
    "selection_projects",
    "selection_photos",
    "notifications",
    "wechat_subscriptions",
    "feedbacks",
  ])
    target[name] = [];
  for (const old of source.tenants) {
    const home = JSON.parse(old.home_json);
    if (home.id !== old.id) throw new Error("HOME_OWNER_MISMATCH");
    const wx = oneIdentity(
      (source.wechat_accounts || []).filter((row) => row.tenant_id === old.id),
      "wechat",
    );
    const password = oneIdentity(
      (source.password_accounts || []).filter(
        (row) => row.tenant_id === old.id,
      ),
      "phone",
    );
    const security =
      (source.account_security || []).find((row) => row.tenant_id === old.id) ||
      {};
    const preferences = Object.fromEntries(
      (source.wechat_preferences || [])
        .filter((row) => row.tenant_id === old.id)
        .map((row) => [
          row.kind,
          { enabled: !!row.enabled, updatedAt: row.updated_at },
        ]),
    );
    const reminder = (source.wechat_reminder_settings || []).find(
      (row) => row.tenant_id === old.id,
    );
    const parts = encodeHome(home, old.published, stamp);
    attachUploadReferences(
      parts,
      (source.uploads || []).filter((row) => row.tenant_id === old.id),
    );
    assert.deepEqual(
      decodeHome(parts, { member_status: home.memberStatus }),
      home,
      "HOME_CODEC_MISMATCH",
    );
    const account = {
      id: old.id,
      plan: old.plan,
      version: old.version,
      auth_version: 1,
      quota_bytes: old.quota_bytes,
      used_bytes: old.used_bytes,
      reserved_bytes: old.reserved_bytes,
      wechat_app_id: wx?.app_id || null,
      wechat_open_id: wx?.open_id || null,
      phone: password?.phone || null,
      password_hash: password?.password_hash ?? null,
      password_disabled: password?.disabled || 0,
      member_status: home.memberStatus ?? null,
      membership_expires_at: timestamp(home.membershipExpiresAt),
      status: security.closed_at
        ? "closed"
        : security.closure_requested_at
          ? "closing"
          : "active",
      password_changed_at: security.password_changed_at || 0,
      closure_requested_at: security.closure_requested_at || 0,
      closure_due_at: security.closure_due_at || 0,
      published_before_closure: security.published_before_closure || 0,
      closed_at: security.closed_at || 0,
      business_settings: {},
      notification_settings: {
        preferences,
        leadMinutes: reminder?.lead_minutes || 1440,
      },
      created_at: stamp,
      updated_at: stamp,
    };
    target.tenants.push(account);
    target.home_settings.push({
      ...parts.settings,
      content_version: old.version,
      permission_version: old.version,
    });
    target.works.push(...parts.works);
    target.work_media.push(...parts.media);
    target.work_category_links.push(...parts.links);
    target.service_packages.push(...parts.services);
  }
  const hash = (value) => createHash("sha256").update(value).digest("hex");
  const sessions = new Map(
    (source.sessions || []).map((session) => [
      session.token_hash,
      {
        ...session,
        auth_version: 1,
        revoked_at: 0,
        created_at: stamp,
        login_ticket_hash: null,
        ticket_expires_at: null,
      },
    ]),
  );
  const tombstone = (ticketHash, tenantId, expiresAt) => ({
    token_hash: hash("legacy-revoked:" + ticketHash),
    tenant_id: tenantId || null,
    auth_version: 1,
    expires_at: expiresAt,
    revoked_at: stamp,
    created_at: stamp,
    login_ticket_hash: ticketHash,
    ticket_expires_at: expiresAt,
  });
  for (const code of source.access_codes || [])
    if (code.used_at && code.expires_at > stamp - 3600) {
      const row = tombstone(code.code_hash, code.tenant_id, code.expires_at);
      sessions.set(row.token_hash, row);
    }
  for (const ticket of source.desktop_wechat_logins || [])
    if (ticket.expires_at > stamp - 3600) {
      const ticketHash = hash("desktop:" + ticket.id),
        session = ticket.session_hash
          ? sessions.get(ticket.session_hash)
          : null;
      if (
        ticket.status === "claimed" &&
        session &&
        session.expires_at > stamp
      ) {
        session.login_ticket_hash = ticketHash;
        session.ticket_expires_at = ticket.expires_at;
      } else if (["claimed", "cancelled", "denied"].includes(ticket.status)) {
        const row = tombstone(ticketHash, ticket.tenant_id, ticket.expires_at);
        sessions.set(row.token_hash, row);
        if (session) session.revoked_at = stamp;
      }
    }
  target.sessions = [...sessions.values()];

  const configCollections = new Set([
    "opusClassify",
    "opusCollection",
    "servicePackageClassify",
    "userCustomerChannelSet",
    "userCustomerLevelSet",
    "scheduleType",
    "scheduleTodaySetting",
    "selectPhotoPreset",
    "navigationMenu",
    "imageText",
    "homeCoverVideo",
    "userConfig",
    "$settings",
    "$profile",
  ]);
  for (const record of source.desktop_records || []) {
    const row = JSON.parse(record.data),
      tenant = target.tenants.find((item) => item.id === record.tenant_id);
    if (!tenant) throw new Error("DESKTOP_OWNER_MISSING");
    if (desktopEntities[record.collection]) {
      target[desktopEntities[record.collection]].push(
        encodeDesktopEntity(record.collection, tenant.id, record.row_id, row),
      );
      continue;
    }
    switch (record.collection) {
      case "opus": {
        const work = target.works.find(
          (item) => item.tenant_id === tenant.id && item.id === record.row_id,
        );
        if (!work) throw new Error("DESKTOP_WORK_MISSING_FROM_HOME");
        work.metadata.desktop = row;
        break;
      }
      case "servicePackage": {
        const service = target.service_packages.find(
          (item) => item.tenant_id === tenant.id && item.id === record.row_id,
        );
        if (!service) throw new Error("DESKTOP_SERVICE_MISSING_FROM_HOME");
        service.metadata.desktop = row;
        break;
      }
      default:
        if (!configCollections.has(record.collection))
          throw new Error("UNKNOWN_DESKTOP_COLLECTION");
        (tenant.business_settings[record.collection] ||= []).push(row);
    }
  }
  const notifications = new Map(),
    eventIds = new Map();
  let nextId = Math.max(
    0,
    ...(source.account_notifications || []).map((row) => row.id),
  );
  for (const old of source.account_notifications || []) {
    const row = {
      ...old,
      event_key: old.event_key.startsWith("business:")
        ? old.event_key.slice(9)
        : old.event_key,
      kind: old.event_key.startsWith("reward:")
        ? "reward"
        : old.event_key.startsWith("storage:")
          ? "storage"
          : "system",
      payload: {},
      visible_at: old.created_at,
      wechat_state: "skipped",
    };
    notifications.set(`${row.tenant_id}/${row.event_key}`, row);
  }
  for (const old of source.wechat_events || []) {
    const row =
      notifications.get(`${old.tenant_id}/${old.event_key}`) ||
      notifications.get(`${old.tenant_id}/business:${old.event_key}`);
    const payload = JSON.parse(old.payload);
    const merged = row || {
      id: ++nextId,
      tenant_id: old.tenant_id,
      event_key: old.event_key,
      title: payload.title || "业务通知",
      content: payload.detail || "",
      destination: "",
      path: payload.page || "",
      created_at: old.created_at,
      visible_at: old.due_at,
      read_at: 0,
    };
    Object.assign(merged, {
      kind: old.kind,
      payload,
      wechat_state: old.state,
      due_at: old.due_at,
      expires_at: old.expires_at,
      sent_at: old.sent_at,
      attempts: old.attempts,
      lease_token: old.lease_token,
      lease_until: old.lease_until,
      result_code: old.result_code === null ? null : String(old.result_code),
    });
    notifications.set(`${merged.tenant_id}/${merged.event_key}`, merged);
    eventIds.set(old.id, merged.id);
  }
  target.notifications = [...notifications.values()];
  target.wechat_subscriptions = (source.wechat_grants || []).map(
    ({ event_id, ...row }) => ({
      ...row,
      notification_id: event_id == null ? null : eventIds.get(event_id),
    }),
  );
  target.feedbacks = (source.feedbacks || []).map((row) => ({
    id: row.id,
    tenant_id: row.tenant_id,
    request_key: row.request_key,
    fingerprint: row.fingerprint,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.created_at,
    status: "submitted",
    diagnostics: JSON.parse(row.diagnostics_json),
    account_snapshot: JSON.parse(row.account_json),
    server_snapshot: JSON.parse(row.server_json),
    images: JSON.parse(row.image_ids_json).map((id) => {
      const image = (source.feedback_uploads || []).find(
        (item) =>
          item.id === id &&
          item.tenant_id === row.tenant_id &&
          item.feedback_id === row.id,
      );
      if (!image) throw new Error("FEEDBACK_IMAGE_BINDING_MISSING");
      return {
        id,
        objectKey: image.object_key,
        mime: image.mime,
        size: image.expected_size,
        createdAt: image.created_at,
      };
    }),
  }));
  return target;
}

async function insertRows(client, table, rows, columnsByTable) {
  const allowed = columnsByTable.get(table);
  if (!allowed) throw new Error(`UNKNOWN_TARGET_TABLE ${table}`);
  const groups = new Map();
  for (const row of rows) {
    const keys = Object.keys(row).sort();
    if (keys.some((key) => !allowed.has(key)))
      throw new Error(`UNKNOWN_TARGET_COLUMN ${table}`);
    const signature = keys.join(",");
    const group = groups.get(signature) || { keys, rows: [] };
    group.rows.push(row);
    groups.set(signature, group);
  }
  for (const group of groups.values()) {
    const columns = group.keys.map((key) => `"${key}"`).join(",");
    for (let offset = 0; offset < group.rows.length; offset += 250) {
      await client.query(
        `INSERT INTO "${table}"(${columns}) SELECT ${columns} FROM jsonb_populate_recordset(NULL::"${table}",$1::jsonb)`,
        [JSON.stringify(group.rows.slice(offset, offset + 250))],
      );
    }
  }
}

export async function importLegacy(pool, snapshot) {
  const target = convertLegacy(snapshot);
  await migratePostgres(pool);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(716836136)");
    const columns = (
      await client.query(
        "SELECT table_name,column_name FROM information_schema.columns WHERE table_schema=current_schema()",
      )
    ).rows;
    const byTable = new Map();
    for (const row of columns) {
      const set = byTable.get(row.table_name) || new Set();
      set.add(row.column_name);
      byTable.set(row.table_name, set);
    }
    for (const name of Object.keys(target)) {
      if ((await client.query(`SELECT 1 FROM "${name}" LIMIT 1`)).rowCount)
        throw new Error(`IMPORT_REQUIRES_EMPTY_DATABASE ${name}`);
    }
    // Keep foreign keys enabled. Quota totals and the legacy commit marker are
    // imported as recorded, without replaying operational side effects.
    await client.query("ALTER TABLE uploads DISABLE TRIGGER USER");
    await client.query("ALTER TABLE desktop_commits DISABLE TRIGGER USER");
    const order = [
      "tenants",
      "home_settings",
      "sessions",
      "uploads",
      "works",
      "work_media",
      "work_category_links",
      "service_packages",
      "customers",
      "customer_ledger",
      "schedules",
      "bookings",
      "selection_projects",
      "selection_photos",
      "desktop_commits",
      "work_access",
      "visitors",
      "visitor_events",
      "visitor_accounts",
      "visitor_settings",
      "visitor_blocks",
      "resource_likes",
      "likes_shares",
      "media_deletions",
      "storage_expansion_requests",
      "selection_links",
      "selection_access",
      "selection_submissions",
      "notifications",
      "wechat_subscriptions",
      "referral_codes",
      "referrals",
      "referral_purchases",
      "referral_rewards",
      "feedbacks",
      "example_categories",
      "example_entries",
      "legal_documents",
    ];
    for (const name of order)
      await insertRows(client, name, target[name], byTable);
    for (const name of order)
      if (target[name].length) await client.query(`ANALYZE "${name}"`);
    await client.query("ALTER TABLE uploads ENABLE TRIGGER USER");
    await client.query("ALTER TABLE desktop_commits ENABLE TRIGGER USER");
    const counts = {};
    for (const name of order) {
      const count = Number(
        (await client.query(`SELECT COUNT(*) total FROM "${name}"`)).rows[0]
          .total,
      );
      assert.equal(count, target[name].length, `ROW_COUNT_MISMATCH ${name}`);
      counts[name] = count;
    }
    for (const table of ["notifications", "visitor_events"]) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence($1,'id'),COALESCE((SELECT MAX(id) FROM "${table}"),1),(SELECT COUNT(*)>0 FROM "${table}"))`,
        [table],
      );
    }
    const accounts = (await client.query("SELECT * FROM tenants ORDER BY id"))
      .rows;
    for (const account of accounts) {
      const id = account.id;
      const records = {
        settings: (
          await client.query("SELECT * FROM home_settings WHERE tenant_id=$1", [
            id,
          ])
        ).rows[0],
        works: (
          await client.query(
            "SELECT * FROM works WHERE tenant_id=$1 ORDER BY sort_order,id",
            [id],
          )
        ).rows,
        media: (
          await client.query(
            "SELECT * FROM work_media WHERE tenant_id=$1 ORDER BY sort_order,id",
            [id],
          )
        ).rows,
        links: (
          await client.query(
            "SELECT * FROM work_category_links WHERE tenant_id=$1",
            [id],
          )
        ).rows,
        services: (
          await client.query(
            "SELECT * FROM service_packages WHERE tenant_id=$1 ORDER BY sort_order,id",
            [id],
          )
        ).rows,
      };
      assert.deepEqual(
        decodeHome(records, account),
        JSON.parse(
          snapshot.tables.tenants.find((row) => row.id === id).home_json,
        ),
        "DATABASE_HOME_MISMATCH",
      );
    }
    await client.query("COMMIT");
    return {
      sourceSha256: snapshot.audit.sourceSha256,
      rows: counts,
      accountRoundTrips: accounts.length,
      status: "verified",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [input, report] = process.argv.slice(2);
  if (!input || !report) throw new Error("需要迁移输入路径和差异报告路径");
  const password = process.env.PGPASSWORD_FILE
    ? (await readFile(process.env.PGPASSWORD_FILE, "utf8")).trim()
    : undefined;
  const pool = new Pool({ max: 1, ...(password ? { password } : {}) });
  try {
    const result = await importLegacy(
      pool,
      JSON.parse(await readFile(input, "utf8")),
    );
    await writeFile(report, JSON.stringify(result, null, 2), { mode: 0o600 });
    console.log("数据导入与逐账号主页校验已通过");
  } finally {
    await pool.end();
  }
}
