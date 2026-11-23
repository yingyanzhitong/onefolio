import { membershipHome } from "./membership";
import {
  releaseUnreferencedMedia,
  workMediaIds,
  mediaReleaseEnabled,
} from "./media-lifecycle";
import { loadPortfolio, writePortfolio } from "./portfolio-store";
import {
  desktopEntities,
  encodeDesktopEntity,
  decodeDesktopEntity,
} from "./desktop-entities";
import { navigationMenus } from "../../src/domain/navigation";
import {
  ApiError,
  requireValue,
  type Env,
  type HomePage,
  type Tenant,
} from "./types";
import type { Statement } from "./database";
import { ownerWork } from "./work-password";

export type Row = Record<string, any>;
export type Workspace = {
  schema: 1;
  profile: Row;
  tables: Record<string, Row[]>;
  settings: Row;
};

export class DesktopRepository {
  dirty = false;
  constructor(
    public state: Workspace,
    private readonly idFloors: Record<string, number> = {},
  ) {}
  save() {
    this.dirty = true;
  }
  rows(table: string): Row[] {
    return (this.state.tables[table] ??= []);
  }
  upsert(table: string, input: Row): Row {
    const rows = this.rows(table);
    const existing = rows.find((row) => String(row.id) === String(input.id));
    const now = new Date().toISOString();
    const nextId =
      Math.max(
        this.idFloors[table] || 0,
        ...rows.map((row) => Number(row.id)).filter(Number.isSafeInteger),
      ) + 1;
    const next = {
      // 旧档期可能缺少创建时间，编辑时保留该状态，避免被标为新建。
      createTime: table === "schedule" && existing ? existing.createTime : now,
      ...existing,
      ...input,
      id: existing?.id ?? (input.id !== "" ? input.id : null) ?? nextId,
      updateTime: now,
    };
    if (Number.isSafeInteger(Number(next.id)))
      this.idFloors[table] = Math.max(
        this.idFloors[table] || 0,
        Number(next.id),
      );
    if (existing) rows[rows.indexOf(existing)] = next;
    else rows.unshift(next);
    this.save();
    return next;
  }
  remove(table: string, ids: unknown[]) {
    const strings = new Set(ids.map(String));
    this.state.tables[table] = this.rows(table).filter(
      (row) => !strings.has(String(row.id)),
    );
    if (!this.state.tables[table].length)
      this.state.settings[`empty:${table}`] = true;
    this.save();
  }
  page(table: string, input: Row = {}, selectedRows?: Row[]): Row {
    const filter = input.param ?? input;
    let rows = (selectedRows ?? this.rows(table)).filter((row) => {
      for (const key of [
        "opusClassifyId",
        "collectionId",
        "servicePackageClassifyId",
        "status",
        "isOpen",
        "channelId",
        "levelId",
        "gender",
      ]) {
        if (table !== "onlineBooking" && key === "status" && Number(filter[key]) === 0) continue;
        if (
          filter[key] == null ||
          filter[key] === "" ||
          filter[key] === "all" ||
          String(filter[key]) === "-1"
        )
          continue;
        if (
          key === "opusClassifyId" &&
          (row.opusClassifyInfo ?? []).some(
            (item: Row) =>
              String(item.classifyId ?? item.id) === String(filter[key]),
          )
        )
          continue;
        if (String(row[key]) !== String(filter[key])) return false;
      }
      for (const key of ["name", "phone", "wechatNumber"]) {
        if (
          filter[key] &&
          !String(row[key] ?? "")
            .toLowerCase()
            .includes(String(filter[key]).toLowerCase())
        )
          return false;
      }
      const query = String(
        filter.keyword ?? filter.searchKey ?? "",
      ).toLowerCase();
      return !query || JSON.stringify(row).toLowerCase().includes(query);
    });
    if (
      table === "opus" &&
      filter.opusClassifyId &&
      filter.opusClassifyId !== "all"
    ) {
      const order = (row: Row) =>
        row.opusClassifyInfo?.find(
          (link: Row) =>
            String(link.classifyId ?? link.id) ===
            String(filter.opusClassifyId),
        )?.orderNumber ??
        row.orderNumber ??
        0;
      rows.sort((a, b) => order(a) - order(b));
    }
    const total = rows.length;
    const pageIndex = Math.max(
      1,
      Number(input.pageIndex ?? input.pageNum ?? 1),
    );
    const pageSize = Math.min(
      10000,
      Math.max(1, Number(input.pageSize ?? 100)),
    );
    rows = rows.slice((pageIndex - 1) * pageSize, pageIndex * pageSize);
    return {
      items: rows,
      records: rows,
      list: rows,
      total,
      totalCount: total,
      pageIndex,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasNext: pageIndex * pageSize < total,
    };
  }
}

export const desktopTables = new Set([
  "opus",
  "opusClassify",
  "opusCollection",
  "servicePackage",
  "servicePackageClassify",
  "userCustomer",
  "userCustomerChannelSet",
  "userCustomerLevelSet",
  "schedule",
  "scheduleType",
  "scheduleTodaySetting",
  "selectPhoto",
  "selectPhotoDetail",
  "selectPhotoPreset",
  "onlineBooking",
  "navigationMenu",
  "imageText",
  "homeCoverVideo",
  "userConfig",
  "customerLedger",
]);

export function pageInput(input: Row) {
  for (const key of ["pageIndex", "pageNum", "pageSize"]) {
    if (input[key] !== undefined)
      requireValue(
        Number.isSafeInteger(Number(input[key])) &&
          Number(input[key]) > 0 &&
          Number(input[key]) <= 10000,
        "分页参数无效",
      );
  }
}

export function workRow(work: HomePage["works"][number], extra: Row = {}): Row {
  const visible = ownerWork(work);
  return {
    ...extra,
    id: extra.id ?? work.id,
    name: work.name,
    describe: work.description,
    coverUrl: work.cover,
    cutUrl: work.cutCover || work.cover,
    coverAspectRatio: work.coverAspectRatio || "1.5",
    collectionId: work.collectionId ?? 1,
    isOpen: work.published === false ? 1 : 0,
    isTop: work.pinned ? 1 : 0,
    type: work.videoUrl ? 1 : 0,
    pageView: work.detail?.viewCount || 0,
    showCreateTime: work.date || "",
    picLayout: String(work.detail?.layout || 0),
    isAllowSave: work.detail?.imageSavingAllowed === false ? 1 : 0,
    isShowCreateTime: work.detail?.showCreatedAt === false ? 1 : 0,
    accessPasswordEnabled: visible.accessPasswordEnabled,
    opusClassifyInfo: (
      work.categoryIds || (work.categoryId ? [work.categoryId] : [])
    ).map((id, index) => ({
      classifyId: id,
      opusClassifyName: work.categoryNames?.[index] || "",
    })),
    opusDetailsInfos:
      work.detail?.media?.map((item) => ({
        ...item,
        isCover: item.isCover ? 1 : 0,
      })) ||
      (work.videoUrl
        ? [{ url: work.videoUrl, type: 1, isCover: 1 }]
        : work.images.map((url, index) => ({
            url,
            type: 0,
            isCover: index === 0 ? 1 : 0,
          }))),
  };
}

export async function loadDesktop(
  env: Env,
  tenant: Tenant,
  table: string,
  input: Row,
) {
  // 媒体行独立存储，常规页面不加载底片。详情页只读取当前项目的底片。
  const projectRead =
    table === "selectPhoto" && ["getByIdPage"].includes(input.__action);
  const detailWrite =
    table === "selectPhoto" &&
    [
      "uploadSelectPhotoDetail",
      "batchRemoveDetail",
      "updateShootingTime",
      "remove",
    ].includes(input.__action);
  const read = async (db: Env["DB"]) => {
    const account = await db
      .prepare(
        "SELECT version,business_settings,status,auth_version FROM tenants WHERE id=?",
      )
      .bind(tenant.id)
      .first<{
        version: number;
        business_settings: Row;
        status: string;
        auth_version: number;
      }>();
    if (
      !account ||
      account.status !== "active" ||
      (tenant.auth_version !== undefined &&
        account.auth_version !== tenant.auth_version)
    )
      throw new ApiError(401, "UNAUTHORIZED", "登录状态已变化，请重新登录");
    if (account.version !== tenant.version) {
      const current = await loadPortfolio(db, tenant.id);
      if (!current) throw new ApiError(401, "UNAUTHORIZED", "账号不可用");
      Object.assign(tenant, current, {
        home_json: JSON.stringify(membershipHome(current)),
      });
    }
    const records: { collection: string; row_id: string; data: string }[] = [];
    for (const [collection, rows] of Object.entries(
      account.business_settings,
    )) {
      if (!Array.isArray(rows)) continue;
      for (const row of rows)
        records.push({
          collection,
          row_id: String(row.id ?? "1"),
          data: JSON.stringify(row),
        });
    }
    const collections = await db
      .prepare("SELECT collections FROM home_settings WHERE tenant_id=?")
      .bind(tenant.id)
      .first<{ collections: Row[] }>();
    if (collections?.collections.length) {
      for (let index = records.length - 1; index >= 0; index--)
        if (records[index].collection === "opusCollection")
          records.splice(index, 1);
      for (const row of collections.collections)
        records.push({
          collection: "opusCollection",
          row_id: String(row.id),
          data: JSON.stringify(row),
        });
    }
    for (const [collection, name] of Object.entries(desktopEntities)) {
      if (collection === "selectPhotoDetail" && !projectRead && !detailWrite)
        continue;
      const filter =
        collection === "selectPhotoDetail" && projectRead
          ? " AND project_id=$2"
          : "";
      const customer = collection === "userCustomer" ? " AND deleted_at=0" : "";
      const rows = (
        await db.query<Row>(
          `SELECT * FROM ${name} WHERE tenant_id=$1${filter}${customer}`,
          [tenant.id, ...(filter ? [String(input.id ?? "")] : [])],
        )
      ).results;
      for (const row of rows)
        records.push({
          collection,
          row_id: row.id,
          data: JSON.stringify(decodeDesktopEntity(collection, row)),
        });
    }
    for (const [collection, name] of [
      ["opus", "works"],
      ["servicePackage", "service_packages"],
    ]) {
      const rows = (
        await db.query<Row>(
          `SELECT id,metadata->'desktop' data FROM ${name} WHERE tenant_id=$1 AND metadata ? 'desktop'`,
          [tenant.id],
        )
      ).results;
      for (const row of rows)
        records.push({
          collection,
          row_id: row.id,
          data: JSON.stringify(row.data),
        });
    }
    const totals = (
      await db.query<Row>(
        `SELECT project_id project,COUNT(*) FILTER (WHERE type=0) originals,
      COUNT(*) FILTER (WHERE type=2) retouched,COUNT(*) FILTER (WHERE selected=1) selected FROM selection_photos WHERE tenant_id=$1 GROUP BY project_id`,
        [tenant.id],
      )
    ).results;
    const floor = await db.query<{ value: number }>(
      "SELECT COALESCE(MAX(CASE WHEN id~'^[0-9]{1,15}$' THEN id::bigint END),0) value FROM customers WHERE tenant_id=$1",
      [tenant.id],
    );
    return {
      records,
      totals,
      idFloors: { userCustomer: floor.results[0].value },
    };
  };
  const snapshot = env.DB.inTransaction
    ? await read(env.DB)
    : await env.DB.transaction(read, { readOnly: true, repeatableRead: true });
  const result = { results: snapshot.records };
  const stored = new Map<string, string>();
  const state: Workspace = { schema: 1, profile: {}, tables: {}, settings: {} };
  for (const entry of result.results) {
    const row = JSON.parse(entry.data);
    stored.set(`${entry.collection}/${entry.row_id}`, entry.data);
    if (entry.collection === "$settings") state.settings = row;
    else if (entry.collection === "$profile") state.profile = row;
    else (state.tables[entry.collection] ??= []).push(row);
  }
  for (const name of desktopTables) state.tables[name] ??= [];
  for (const rows of Object.values(state.tables))
    rows.sort(
      (a, b) =>
        Number(a.sort ?? a.orderNumber ?? 0) -
          Number(b.sort ?? b.orderNumber ?? 0) || Number(b.id) - Number(a.id),
    );
  const home = JSON.parse(tenant.home_json) as HomePage;
  state.profile = {
    ...state.profile,
    id: tenant.id,
    userId: tenant.id,
    name: home.name,
    nickName: home.name,
    homeName: home.name,
    logoUrl: home.logo,
    phone: home.phone,
    wechat: home.wechat,
    intro: home.synopsis,
    address: home.address,
    isOpen: tenant.published,
  };
  state.tables.opus = home.works.map((work) =>
    workRow(
      work,
      state.tables.opus.find((row) => String(row.id) === work.id),
    ),
  );
  state.tables.servicePackage = home.services.map((service) => ({
    ...state.tables.servicePackage.find((row) => String(row.id) === service.id),
    id: service.id,
    name: service.name,
    amount: service.amount,
    deposit: service.deposit,
    serviceDetails: service.description,
    tips: service.tips || "",
    isOpen: service.published === false ? 0 : 1,
    servicePackagePics: (
      service.images || (service.cover ? [service.cover] : [])
    ).map((url, index) => ({ url, isCover: index === 0 ? 1 : 0 })),
    servicePackageClassifyIds: service.categoryIds || [],
  }));
  const flatten = (
    categories: HomePage["categories"],
    parentId: string | number = 0,
  ): Row[] =>
    categories.flatMap((category) => [
      {
        ...state.tables.opusClassify.find(
          (row) => String(row.id) === category.id,
        ),
        id: category.id,
        name: category.name,
        coverUrl: category.cover,
        collectionId: category.collectionId || 1,
        parentId,
      },
      ...flatten(category.children || [], category.id),
    ]);
  state.tables.opusClassify = flatten(home.categories);
  state.tables.servicePackageClassify = (home.serviceCategories || []).map(
    (category) => ({
      id: category.id,
      name: category.name,
      coverUrl: category.cover,
    }),
  );
  if (
    !state.tables.opusCollection.length &&
    !state.settings["empty:opusCollection"]
  )
    state.tables.opusCollection.push({
      id: 1,
      name: "默认作品集",
      isCommon: 0,
      isDefault: 0,
    });
  if (
    !state.tables.scheduleType.length &&
    !state.settings["empty:scheduleType"]
  )
    state.tables.scheduleType.push({
      id: 1,
      name: "拍摄",
      color: "#0067ff",
      sort: 0,
    });
  if (table === "selectPhoto" && !projectRead && !detailWrite) {
    const totals = { results: snapshot.totals };
    for (const project of state.tables.selectPhoto) {
      const counts = totals.results.find(
        (row) =>
          row.project === String(project.id) ||
          (Number.isSafeInteger(project.id) &&
            Number(row.project) === project.id),
      );
      project.__oriPicTotal = counts?.originals || 0;
      project.__jxPicTotal = counts?.retouched || 0;
      project.__selectedTotal = counts?.selected || 0;
    }
  }
  state.tables.navigationMenu = navigationMenus(home).map((menu) => ({
    ...state.tables.navigationMenu.find((row) => String(row.id) === menu.id),
    id: menu.id,
    name: menu.name,
    collectionId: menu.collectionId,
    menuType: { home: 1, works: 2, about: 3, services: 4 }[menu.kind],
    isEnabled: menu.enabled ? 0 : 1,
    isFixed: menu.fixed ? 0 : 1,
    orderNumber: menu.orderNumber,
  }));
  const coverExtras = state.tables.homeCoverVideo;
  state.tables.homeCoverVideo = [
    ...home.covers.map((url, index) => ({
      ...coverExtras.find((row) => row.url === url),
      id: index + 1,
      type: 0,
      url,
    })),
    ...(home.coverVideo ? [{ id: 1001, type: 1, url: home.coverVideo }] : []),
    ...(home.videoUrl ? [{ id: 1002, type: 2, url: home.videoUrl }] : []),
  ];
  if (home.brandIntroduction)
    state.tables.imageText = [
      {
        id: 1,
        title: home.brandIntroduction.title,
        content: home.brandIntroduction.synopsis || "",
        imageUrl: home.brandIntroduction.cover,
        subtitle: home.brandIntroduction.subtitle,
        synopsis: home.brandIntroduction.synopsis || "",
        coverImage: home.brandIntroduction.cover || "",
        coverCutImage: "",
        images: home.brandIntroduction.images || [],
        imageTextDetailsInfos: (home.brandIntroduction.images || []).map((url, index) => ({id: index + 1, url})),
      },
    ];
  Object.assign(state.settings, {
    opus_layout: String(home.workDisplay?.layoutType ?? 4),
    classify_style: String(home.workDisplay?.classifyStyle ?? 0),
    opus_show_position: String(home.workDisplay?.opusShowPosition ?? 0),
    opus_show_headers: home.workDisplay?.showHeaders ? "1" : "0",
    opus_classify_show_all: home.workDisplay?.hideAll ? "1" : "0",
    service_package_sort: String(home.serviceSort || 0),
  });
  const repo = new DesktopRepository(state, snapshot.idFloors);
  const persistedKeys = new Set(stored.keys());
  stored.clear();
  for (const [name, rows] of Object.entries(state.tables))
    for (const row of rows)
      stored.set(
        `${name}/${row.id}`,
        JSON.stringify(row, (key, value) =>
          key.startsWith("__") ? undefined : value,
        ),
      );
  stored.set("$profile/1", JSON.stringify(state.profile));
  stored.set("$settings/1", JSON.stringify(state.settings));
  const baseline = JSON.stringify(state);
  return { repo, home, stored, baseline, persistedKeys };
}

export async function commitDesktop(
  env: Env,
  tenant: Tenant,
  repo: DesktopRepository,
  stored: Map<string, string>,
  home: HomePage,
  extraStatements: Statement[] = [],
) {
  const records = new Map<string, string>();
  for (const [table, rows] of Object.entries(repo.state.tables))
    for (const row of rows)
      records.set(
        `${table}/${row.id}`,
        JSON.stringify(row, (key, value) =>
          key.startsWith("__") ? undefined : value,
        ),
      );
  records.set("$settings/1", JSON.stringify(repo.state.settings));
  records.set("$profile/1", JSON.stringify(repo.state.profile));
  try {
    const commit = async (db: Env["DB"]) => {
      await db
        .prepare(
          `INSERT INTO desktop_commits(tenant_id,expected_version) VALUES(?,?)
        ON CONFLICT(tenant_id) DO UPDATE SET expected_version=excluded.expected_version`,
        )
        .bind(tenant.id, tenant.version)
        .run();
      await writePortfolio(
        db,
        tenant,
        home,
        Number(repo.state.profile.isOpen ?? tenant.published),
      );
      const account = await db
        .prepare("SELECT business_settings FROM tenants WHERE id=?")
        .bind(tenant.id)
        .first<{ business_settings: Row }>();
      const settings = account!.business_settings;
      const configChanges = new Set<string>();
      for (const [key, data] of records) {
        if (stored.get(key) === data) continue;
        const separator = key.indexOf("/"),
          collection = key.slice(0, separator),
          id = key.slice(separator + 1),
          row = JSON.parse(data);
        if (collection === "opus" || collection === "servicePackage") {
          const name = collection === "opus" ? "works" : "service_packages";
          await db.query(
            `UPDATE ${name} SET metadata=jsonb_set(metadata,'{desktop}',$3::jsonb) WHERE tenant_id=$1 AND id=$2`,
            [tenant.id, id, data],
          );
        } else if (desktopEntities[collection]) {
          const entity = encodeDesktopEntity(collection, tenant.id, id, row),
            name = desktopEntities[collection],
            columns = Object.keys(entity);
          const updates = columns
            .filter((key) => !["tenant_id", "id"].includes(key))
            .map((key) => `"${key}"=excluded."${key}"`);
          if (
            collection !== "customerLedger" &&
            collection !== "selectPhotoDetail"
          )
            updates.push(`version=${name}.version+1`);
          const result = await db.query(
            `INSERT INTO ${name}(${columns.join(",")}) SELECT ${columns.join(",")}
            FROM jsonb_populate_record(NULL::${name},$1::jsonb) ON CONFLICT(tenant_id,id) DO UPDATE SET ${updates.join(",")}
            ${collection === "userCustomer" ? "WHERE customers.deleted_at=0" : ""}`,
            [JSON.stringify(entity)],
          );
          if (!result.meta.changes)
            throw new ApiError(
              409,
              "RECORD_REMOVED",
              "记录已删除，请刷新后重试",
            );
        } else configChanges.add(collection);
      }
      const deleted = new Map<string, string[]>();
      for (const key of stored.keys()) {
        if (records.has(key)) continue;
        const separator = key.indexOf("/"),
          collection = key.slice(0, separator),
          ids = deleted.get(collection) || [];
        ids.push(key.slice(separator + 1));
        deleted.set(collection, ids);
      }
      for (const [collection, ids] of deleted) {
        if (collection === "opus" || collection === "servicePackage") continue;
        const name = desktopEntities[collection];
        if (name)
          await db.query(
            collection === "userCustomer"
              ? "UPDATE customers SET deleted_at=$3 WHERE tenant_id=$1 AND id=ANY($2::text[])"
              : `DELETE FROM ${name} WHERE tenant_id=$1 AND id=ANY($2::text[])`,
            [
              tenant.id,
              ids,
              ...(collection === "userCustomer"
                ? [Math.floor(Date.now() / 1000)]
                : []),
            ],
          );
        else configChanges.add(collection);
      }
      for (const collection of configChanges) {
        settings[collection] =
          collection === "$settings"
            ? [repo.state.settings]
            : collection === "$profile"
              ? [repo.state.profile]
              : repo.rows(collection);
        if (collection === "opusCollection") {
          await db.query(
            "UPDATE home_settings SET collections=$2 WHERE tenant_id=$1",
            [tenant.id, JSON.stringify(repo.rows(collection))],
          );
          delete settings[collection];
        }
      }
      if (configChanges.size)
        await db.query("UPDATE tenants SET business_settings=$2 WHERE id=$1", [
          tenant.id,
          JSON.stringify(settings),
        ]);
      if (mediaReleaseEnabled(env, tenant.id)) {
        const currentIds = new Set(home.works.map((work) => work.id)),
          previous = JSON.parse(tenant.home_json) as HomePage;
        await releaseUnreferencedMedia(
          db,
          tenant.id,
          previous.works
            .filter((work) => !currentIds.has(work.id))
            .flatMap(workMediaIds),
        );
      }
      await db.batch(extraStatements);
    };
    if (env.DB.inTransaction) await commit(env.DB);
    else await env.DB.transaction(commit);
  } catch (error) {
    if (String(error).includes("DESKTOP_VERSION_CONFLICT"))
      throw new ApiError(409, "VERSION_CONFLICT", "内容已更新，请刷新后重试");
    throw error;
  }
}
