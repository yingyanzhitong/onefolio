import { isDeepStrictEqual } from "node:util";
import {
  encodeHome,
  decodeHome,
  decodeWork,
  attachUploadReferences,
  type HomeRecords,
} from "./domain-codec";
import { PostgresDatabase } from "./postgres";
import {
  ApiError,
  now,
  requireValue,
  type HomePage,
  type Tenant,
} from "./types";

type Row = Record<string, any>;
async function upsertRows(
  db: PostgresDatabase,
  table: string,
  rows: Row[],
  conflict: string[],
) {
  if (!rows.length) return;
  // All identifiers come from the fixed encoder and call sites in this module.
  const keys = Object.keys(rows[0]),
    columns = keys.map((key) => `"${key}"`).join(",");
  const assignments = keys
    .filter((key) => !conflict.includes(key))
    .map((key) => `"${key}"=excluded."${key}"`);
  if (table === "works")
    assignments.push(
      "access_version=works.access_version+CASE WHEN works.access_password_hash IS DISTINCT FROM excluded.access_password_hash THEN 1 ELSE 0 END",
      "version=works.version+1",
    );
  if (table === "service_packages")
    assignments.push("version=service_packages.version+1");
  for (let offset = 0; offset < rows.length; offset += 250) {
    await db.query(
      `INSERT INTO "${table}"(${columns}) SELECT ${columns} FROM jsonb_populate_recordset(NULL::"${table}",$1::jsonb)
      ON CONFLICT(${conflict.join(",")}) DO UPDATE SET ${assignments.join(",")}`,
      [JSON.stringify(rows.slice(offset, offset + 250))],
    );
  }
}

export async function readHomeRecords(
  db: PostgresDatabase,
  tenantId: string,
  cards: boolean | "none" = false,
): Promise<HomeRecords | null> {
  const settings = (
    await db.query<Row>("SELECT * FROM home_settings WHERE tenant_id=$1", [
      tenantId,
    ])
  ).results[0];
  if (!settings) return null;
  // Queries deliberately share a snapshot and a single connection.
  const works =
    cards === "none"
      ? []
      : (
          await db.query<Row>(
            cards
              ? `SELECT w.*,(SELECT COUNT(*) FROM work_media m WHERE m.tenant_id=w.tenant_id AND m.work_id=w.id AND m.metadata->>'role'='image') card_image_count FROM works w WHERE tenant_id=$1 AND published=1 AND
    (id IN (SELECT id FROM works WHERE tenant_id=$1 AND published=1 ORDER BY pinned DESC,sort_order,id LIMIT 30)
    OR id IN (SELECT work_id FROM (SELECT c.work_id,row_number() OVER(PARTITION BY category_id ORDER BY w.pinned DESC,c.sort_order,w.id) position
      FROM work_category_links c JOIN works w ON w.tenant_id=c.tenant_id AND w.id=c.work_id WHERE c.tenant_id=$1 AND w.published=1) ranked WHERE position<=8)
    OR id IN (SELECT id FROM (SELECT id,row_number() OVER(PARTITION BY collection_id ORDER BY pinned DESC,sort_order,id) position FROM works WHERE tenant_id=$1 AND published=1) ranked WHERE position<=8))
    ORDER BY pinned DESC,sort_order,id`
              : "SELECT * FROM works WHERE tenant_id=$1 ORDER BY sort_order,id",
            [tenantId],
          )
        ).results;
  const media =
    cards === "none"
      ? []
      : (
          await db.query<Row>(
            cards
              ? `SELECT DISTINCT ON (work_id) * FROM work_media WHERE tenant_id=$1 AND work_id=ANY($2::text[])
    AND metadata->>'role'='image' ORDER BY work_id,sort_order,id`
              : "SELECT * FROM work_media WHERE tenant_id=$1 ORDER BY sort_order,id",
            cards ? [tenantId, works.map((work) => work.id)] : [tenantId],
          )
        ).results;
  const links =
    cards === "none"
      ? []
      : (
          await db.query<Row>(
            cards
              ? "SELECT * FROM work_category_links WHERE tenant_id=$1 AND work_id=ANY($2::text[])"
              : "SELECT * FROM work_category_links WHERE tenant_id=$1",
            cards ? [tenantId, works.map((work) => work.id)] : [tenantId],
          )
        ).results;
  const services = (
    await db.query<Row>(
      "SELECT * FROM service_packages WHERE tenant_id=$1 ORDER BY sort_order,id",
      [tenantId],
    )
  ).results;
  return { settings, works, media, links, services };
}

export async function loadPortfolio(
  db: PostgresDatabase,
  tenantId: string,
  cards: boolean | "none" = false,
): Promise<Tenant | null> {
  const read = async (tx: PostgresDatabase) => {
    const account = (
      await tx.query<Row>("SELECT * FROM tenants WHERE id=$1", [tenantId])
    ).results[0];
    if (!account) return null;
    const records = await readHomeRecords(tx, tenantId, cards);
    if (!records) throw new Error("HOME_SETTINGS_MISSING");
    const home = decodeHome(records, account);
    if (cards === true)
      home.works = home.works.map((work, index) => ({
        ...work,
        picTotal:
          work.picTotal ?? Number(records.works[index].card_image_count),
      }));
    return {
      ...account,
      published: records.settings.published,
      home_json: JSON.stringify(home),
    } as Tenant;
  };
  return db.inTransaction
    ? read(db)
    : db.transaction(read, { readOnly: true, repeatableRead: true });
}

export async function loadWork(
  db: PostgresDatabase,
  tenantId: string,
  workId: string,
  published = false,
) {
  const read = async (tx: PostgresDatabase) => {
    const row = (
      await tx.query<Row>(
        `SELECT w.* FROM works w JOIN tenants t ON t.id=w.tenant_id
      JOIN home_settings h ON h.tenant_id=w.tenant_id WHERE w.tenant_id=$1 AND w.id=$2 AND t.status='active'
      AND ($3::boolean=false OR (w.published=1 AND h.published=1))`,
        [tenantId, workId, published],
      )
    ).results[0];
    if (!row) return null;
    const media = (
      await tx.query<Row>(
        "SELECT * FROM work_media WHERE tenant_id=$1 AND work_id=$2 ORDER BY sort_order,id",
        [tenantId, workId],
      )
    ).results;
    const links = (
      await tx.query<Row>(
        "SELECT * FROM work_category_links WHERE tenant_id=$1 AND work_id=$2",
        [tenantId, workId],
      )
    ).results;
    return {
      work: decodeWork(row, media, links),
      accessVersion: row.access_version as number,
    };
  };
  return db.inTransaction
    ? read(db)
    : db.transaction(read, { readOnly: true, repeatableRead: true });
}

// Existing clients still receive their aggregate response. Only changed entities
// are persisted, with optimistic version checking under the account row lock.
export async function writePortfolio(
  tx: PostgresDatabase,
  tenant: Tenant,
  home: HomePage,
  published = tenant.published,
) {
  if (!tx.inTransaction) throw new Error("PORTFOLIO_TRANSACTION_REQUIRED");
  requireValue(home.id === tenant.id, "主页不属于当前账号");
  const stamp = now(),
    previous = JSON.parse(tenant.home_json) as HomePage;
  const parts = encodeHome(home, published, stamp);
  const expiry = home.membershipExpiresAt
    ? Math.floor(Date.parse(home.membershipExpiresAt) / 1000)
    : null;
  requireValue(
    expiry === null || Number.isSafeInteger(expiry),
    "会员有效期格式无效",
  );
  const changed = await tx.query(
    `UPDATE tenants SET version=version+1,updated_at=$1,member_status=$2,membership_expires_at=$3
    WHERE id=$4 AND version=$5 AND status='active' RETURNING version`,
    [stamp, home.memberStatus ?? null, expiry, tenant.id, tenant.version],
  );
  if (!changed.meta.changes)
    throw new ApiError(409, "VERSION_CONFLICT", "内容已更新，请刷新后重试");
  const uploads = (
    await tx.query<Row>(
      "SELECT id,object_key,status,released_at FROM uploads WHERE tenant_id=$1",
      [tenant.id],
    )
  ).results;
  attachUploadReferences(parts, uploads);
  const currentSettings = (
    await tx.query<Row>(
      "SELECT collections FROM home_settings WHERE tenant_id=$1",
      [tenant.id],
    )
  ).results[0];
  await upsertRows(
    tx,
    "home_settings",
    [
      {
        ...parts.settings,
        collections: currentSettings?.collections || [],
        content_version: tenant.version + 1,
        permission_version: tenant.version + 1,
      },
    ],
    ["tenant_id"],
  );

  const oldWorks = new Map(
    (previous.works || []).map((work) => [work.id, work]),
  );
  const newWorks = new Map((home.works || []).map((work) => [work.id, work]));
  const mediaByWork = new Map<string, Row[]>(),
    linksByWork = new Map<string, Row[]>();
  for (const item of parts.media) {
    const rows = mediaByWork.get(item.work_id) || [];
    rows.push(item);
    mediaByWork.set(item.work_id, rows);
  }
  for (const item of parts.links) {
    const rows = linksByWork.get(item.work_id) || [];
    rows.push(item);
    linksByWork.set(item.work_id, rows);
  }
  const oldOrder = new Map(
    (previous.works || []).map((work, index) => [work.id, index]),
  );
  const changedWorks = parts.works.filter(
    (row) =>
      !isDeepStrictEqual(newWorks.get(row.id), oldWorks.get(row.id)) ||
      oldOrder.get(row.id) !== row.sort_order,
  );
  const changedIds = changedWorks.map((row) => row.id);
  const existingWorks = changedIds.length
    ? (
        await tx.query<Row>(
          "SELECT id,created_at,metadata FROM works WHERE tenant_id=$1 AND id=ANY($2::text[])",
          [tenant.id, changedIds],
        )
      ).results
    : [];
  const existingById = new Map(existingWorks.map((row) => [row.id, row]));
  for (const row of changedWorks) {
    const existing = existingById.get(row.id);
    if (existing) {
      row.created_at = existing.created_at;
      if (existing.metadata.desktop)
        row.metadata.desktop = existing.metadata.desktop;
    }
  }
  await upsertRows(tx, "works", changedWorks, ["tenant_id", "id"]);
  if (changedIds.length) {
    await tx.query(
      "DELETE FROM work_media WHERE tenant_id=$1 AND work_id=ANY($2::text[])",
      [tenant.id, changedIds],
    );
    await tx.query(
      "DELETE FROM work_category_links WHERE tenant_id=$1 AND work_id=ANY($2::text[])",
      [tenant.id, changedIds],
    );
    await upsertRows(
      tx,
      "work_media",
      changedIds.flatMap((id) => mediaByWork.get(id) || []),
      ["tenant_id", "work_id", "id"],
    );
    await upsertRows(
      tx,
      "work_category_links",
      changedIds.flatMap((id) => linksByWork.get(id) || []),
      ["tenant_id", "work_id", "category_id"],
    );
  }
  const removed = (previous.works || [])
    .filter((work) => !newWorks.has(work.id))
    .map((work) => work.id);
  if (removed.length)
    await tx.query(
      "DELETE FROM works WHERE tenant_id=$1 AND id=ANY($2::text[])",
      [tenant.id, removed],
    );

  const oldServices = new Map(
    (previous.services || []).map((service, index) => [
      service.id,
      { service, index },
    ]),
  );
  const changedServices = parts.services.filter((row, index) => {
    const old = oldServices.get(row.id);
    return (
      old?.index !== index ||
      !isDeepStrictEqual(old.service, home.services[index])
    );
  });
  const existingServices = changedServices.length
    ? (
        await tx.query<Row>(
          "SELECT id,metadata FROM service_packages WHERE tenant_id=$1 AND id=ANY($2::text[])",
          [tenant.id, changedServices.map((row) => row.id)],
        )
      ).results
    : [];
  const serviceById = new Map(existingServices.map((row) => [row.id, row]));
  for (const row of changedServices) {
    const existing = serviceById.get(row.id);
    if (existing?.metadata.desktop)
      row.metadata.desktop = existing.metadata.desktop;
  }
  await upsertRows(tx, "service_packages", changedServices, [
    "tenant_id",
    "id",
  ]);
  const ids = new Set((home.services || []).map((service) => service.id));
  const removedServices = (previous.services || [])
    .filter((service) => !ids.has(service.id))
    .map((service) => service.id);
  if (removedServices.length)
    await tx.query(
      "DELETE FROM service_packages WHERE tenant_id=$1 AND id=ANY($2::text[])",
      [tenant.id, removedServices],
    );
  return { home, version: tenant.version + 1 };
}

interface WorkCursor {
  version: number;
  pinned: number;
  order: string;
  id: string;
  category: string;
  public: boolean;
  query?: string;
  collection?: string;
}
export async function pageWorks(
  db: PostgresDatabase,
  tenantId: string,
  input: {
    limit?: number;
    cursor?: string;
    category?: string;
    public?: boolean;
    query?: string;
    collection?: string;
  } = {},
) {
  const limit = input.limit ?? 30,
    category = input.category || "",
    isPublic = !!input.public,
    query = input.query?.trim() || "",
    collection = input.collection || "";
  requireValue(query.length <= 100, "关键词过长");
  requireValue(
    Number.isSafeInteger(limit) && limit > 0 && limit <= 100,
    "每页最多100个作品",
  );
  let cursor: WorkCursor | undefined;
  if (input.cursor) {
    try {
      cursor = JSON.parse(Buffer.from(input.cursor, "base64url").toString());
    } catch {
      throw new ApiError(400, "INVALID_CURSOR", "分页位置无效");
    }
    requireValue(
      cursor &&
        Number.isSafeInteger(cursor.version) &&
        [0, 1].includes(cursor.pinned) &&
        typeof cursor.id === "string" &&
        typeof cursor.order === "string" &&
        /^-?\d{1,16}(\.\d{1,8})?$/.test(cursor.order) &&
        cursor.category === category &&
        cursor.public === isPublic &&
        (cursor.query || "") === query &&
        (cursor.collection || "") === collection,
      "分页位置无效",
    );
  }
  const read = async (tx: PostgresDatabase) => {
    const account = (
      await tx.query<Row>(
        `SELECT t.version,t.status,h.published,h.navigation FROM tenants t JOIN home_settings h ON h.tenant_id=t.id WHERE t.id=$1`,
        [tenantId],
      )
    ).results[0];
    if (
      !account ||
      account.status !== "active" ||
      (isPublic && !account.published)
    )
      throw new ApiError(404, "HOME_NOT_FOUND", "主页暂不可访问");
    if (cursor && cursor.version !== account.version)
      throw new ApiError(409, "PAGE_CHANGED", "作品已更新，请重新加载列表");
    const defaultCollection =
      account.navigation?.find(
        (menu: Row) => menu.kind === "works" && menu.fixed !== false,
      )?.collectionId || "";
    const order = category ? "c.sort_order" : "w.sort_order";
    const rows = (
      await tx.query<Row>(
        `SELECT w.*,${order}::text page_order,(SELECT COUNT(*) FROM work_media m WHERE m.tenant_id=w.tenant_id AND m.work_id=w.id AND m.metadata->>'role'='image') card_image_count FROM works w
      ${category ? "JOIN work_category_links c ON c.tenant_id=w.tenant_id AND c.work_id=w.id AND c.category_id=$2" : ""}
      WHERE w.tenant_id=$1 AND ($3::boolean=false OR w.published=1) AND ($9::text='' OR strpos(lower(w.name),lower($9))>0) AND ($10::text='' OR COALESCE(NULLIF(w.collection_id,''),NULLIF($11::text,''))=$10)
      AND ($4::boolean=false OR w.pinned<$5 OR (w.pinned=$5 AND (${order}>$6::numeric OR (${order}=$6::numeric AND w.id>$7))))
      ${category ? "" : "AND $2::text=''"} ORDER BY w.pinned DESC,${order},w.id LIMIT $8`,
        [
          tenantId,
          category,
          isPublic,
          !!cursor,
          cursor?.pinned ?? 0,
          cursor?.order || "0",
          cursor?.id || "",
          limit + 1,
          query,
          collection,
          defaultCollection,
        ],
      )
    ).results;
    const selected = rows.slice(0, limit),
      ids = selected.map((row) => row.id);
    const links = ids.length
      ? (
          await tx.query<Row>(
            "SELECT * FROM work_category_links WHERE tenant_id=$1 AND work_id=ANY($2::text[])",
            [tenantId, ids],
          )
        ).results
      : [];
    const media = ids.length
      ? (
          await tx.query<Row>(
            `SELECT DISTINCT ON(work_id) * FROM work_media
      WHERE tenant_id=$1 AND work_id=ANY($2::text[]) AND metadata->>'role'='image' ORDER BY work_id,sort_order,id`,
            [tenantId, ids],
          )
        ).results
      : [];
    const items = selected.map((row) =>
      decodeWork(
        row,
        media.filter((item) => item.work_id === row.id),
        links.filter((link) => link.work_id === row.id),
      ),
    );
    const last = selected.at(-1);
    const next =
      rows.length > limit && last
        ? Buffer.from(
            JSON.stringify({
              version: account.version,
              pinned: last.pinned,
              order: last.page_order,
              id: last.id,
              category,
              public: isPublic,
              query,
              collection,
            }),
          ).toString("base64url")
        : "";
    return {
      items: items.map((work, index) => ({
        ...work,
        picTotal: work.picTotal ?? Number(selected[index].card_image_count),
      })),
      nextCursor: next,
      version: account.version,
    };
  };
  return db.inTransaction
    ? read(db)
    : db.transaction(read, { readOnly: true, repeatableRead: true });
}
