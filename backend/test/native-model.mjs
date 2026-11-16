import {
  loadPortfolio,
  writePortfolio,
} from "../.tmp/node/portfolio-store.mjs";
import {
  desktopEntities,
  encodeDesktopEntity,
} from "../.tmp/node/desktop-entities.mjs";

const originalFields = [
  "id",
  "plan",
  "home_json",
  "version",
  "published",
  "quota_bytes",
  "used_bytes",
  "reserved_bytes",
];
export async function inspectTenant(db, id, fields = originalFields, column) {
  const value = await loadPortfolio(db, id);
  if (!value) return null;
  if (column !== undefined) return value[column];
  return Object.fromEntries(fields.map((key) => [key, value[key]]));
}
// Fixture writes deliberately retain the caller-supplied legacy account version.
// Requests still execute the production repositories, constraints and transactions.
export async function seedHome(db, id, value, changes = {}) {
  const home = typeof value === "string" ? JSON.parse(value) : value;
  await db.transaction(async (tx) => {
    let existing = (
      await tx.query("SELECT * FROM tenants WHERE id=$1 FOR UPDATE", [id])
    ).results[0];
    if (!existing) {
      await tx.query(
        "INSERT INTO tenants(id,plan,quota_bytes,member_status,membership_expires_at) VALUES($1,$2,$3,$4,$5)",
        [
          id,
          changes.plan || "advanced",
          changes.quota_bytes || 1024,
          home.memberStatus ?? null,
          home.membershipExpiresAt
            ? Math.floor(Date.parse(home.membershipExpiresAt) / 1000)
            : null,
        ],
      );
      existing = (await tx.query("SELECT * FROM tenants WHERE id=$1", [id]))
        .results[0];
    }
    const columns = Object.keys(changes).filter((key) =>
      [
        "plan",
        "quota_bytes",
        "used_bytes",
        "reserved_bytes",
        "version",
      ].includes(key),
    );
    if (columns.length)
      await tx.query(
        `UPDATE tenants SET ${columns.map((key, i) => key + "=$" + (i + 2)).join(",")} WHERE id=$1`,
        [id, ...columns.map((key) => changes[key])],
      );
    const settings = (
      await tx.query("SELECT published FROM home_settings WHERE tenant_id=$1", [
        id,
      ])
    ).results[0];
    const previous = settings
      ? await loadPortfolio(tx, id)
      : {
          ...existing,
          published: 0,
          home_json: JSON.stringify({ ...home, works: [], services: [] }),
        };
    const version = changes.version ?? previous.version;
    await writePortfolio(
      tx,
      previous,
      home,
      changes.published ?? settings?.published ?? 1,
    );
    await tx.query("UPDATE tenants SET version=$2 WHERE id=$1", [id, version]);
    await tx.query(
      "UPDATE home_settings SET content_version=$2,permission_version=$2 WHERE tenant_id=$1",
      [id, version],
    );
  });
}
export async function seedDesktop(db, tenantId, collection, id, value) {
  const row = typeof value === "string" ? JSON.parse(value) : value;
  if (desktopEntities[collection]) {
    const table = desktopEntities[collection],
      entity = encodeDesktopEntity(collection, tenantId, String(id), row),
      keys = Object.keys(entity);
    return db.query(
      `INSERT INTO ${table}(${keys.join(",")}) SELECT ${keys.join(",")} FROM jsonb_populate_record(NULL::${table},$1::jsonb)
   ON CONFLICT(tenant_id,id) DO UPDATE SET ${keys
     .filter((key) => !["tenant_id", "id"].includes(key))
     .map((key) => key + "=excluded." + key)
     .join(",")}`,
      [JSON.stringify(entity)],
    );
  }
  const data = (
    await db.query("SELECT business_settings FROM tenants WHERE id=$1", [
      tenantId,
    ])
  ).results[0].business_settings;
  const rows = (data[collection] || []).filter(
    (item) => String(item.id ?? "1") !== String(id),
  );
  rows.push(row);
  data[collection] = rows;
  return db.query("UPDATE tenants SET business_settings=$2 WHERE id=$1", [
    tenantId,
    JSON.stringify(data),
  ]);
}
export async function failureTrigger(
  db,
  name,
  table,
  operation = "INSERT",
  message = "TEST_ROLLBACK",
  condition = "true",
) {
  if (
    !/^[a-z_]+$/.test(name + table) ||
    !["INSERT", "UPDATE"].includes(operation)
  )
    throw new Error("INVALID_TEST_TRIGGER");
  await db.query(
    `CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF ${condition} THEN RAISE EXCEPTION '${message}'; END IF; RETURN NEW; END $$`,
  );
  return db.query(
    `CREATE TRIGGER ${name} BEFORE ${operation} ON ${table} FOR EACH ROW EXECUTE FUNCTION ${name}()`,
  );
}
export async function seedSecurity(db, id, fields) {
  const keys = Object.keys(fields);
  if (
    keys.some(
      (key) =>
        ![
          "password_changed_at",
          "closure_requested_at",
          "closure_due_at",
          "published_before_closure",
          "closed_at",
        ].includes(key),
    )
  )
    throw new Error("INVALID_SECURITY_FIXTURE");
  const status = fields.closed_at
    ? "closed"
    : fields.closure_requested_at
      ? "closing"
      : undefined;
  if (status) fields = { ...fields, status };
  const columns = Object.keys(fields);
  return db.query(
    `UPDATE tenants SET ${columns.map((key, i) => key + "=$" + (i + 2)).join(",")} WHERE id=$1`,
    [id, ...columns.map((key) => fields[key])],
  );
}
export async function resetRates(context) {
  for await (const keys of context.redisState.scanIterator({
    MATCH: context.namespace + ":rate:*",
    COUNT: 100,
  }))
    if (keys.length) await context.redisState.unlink(keys);
}
export async function rateCount(context, key) {
  return { attempts: await context.state.get("rate", key) };
}
