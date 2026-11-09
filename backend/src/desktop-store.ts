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
  constructor(public state: Workspace) {}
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
        0,
        ...rows.map((row) => Number(row.id)).filter(Number.isSafeInteger),
      ) + 1;
    const next = {
      createTime: now,
      ...existing,
      ...input,
      id: existing?.id ?? (input.id !== "" ? input.id : null) ?? nextId,
      updateTime: now,
    };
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
        if (key === "status" && Number(filter[key]) === 0) continue;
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
    isOpen: work.published === false ? 0 : 1,
    isTop: work.pinned ? 1 : 0,
    type: work.videoUrl ? 1 : 0,
    pageView: work.detail?.viewCount || 0,
    showCreateTime: work.date || "",
    picLayout: String(work.detail?.layout || 0),
    isAllowSave: work.detail?.imageSavingAllowed === false ? 0 : 1,
    isShowCreateTime: work.detail?.showCreatedAt === false ? 0 : 1,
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
  const detailFilter = detailWrite
    ? "1=1"
    : projectRead
      ? "(CAST(json_extract(data,'$.selectPhotoId') AS TEXT)=? OR json_extract(data,'$.selectPhotoId')=?)"
      : "0=1";
  const result = await env.DB.prepare(
    `SELECT collection,row_id,data FROM desktop_records WHERE tenant_id=? AND
    (collection<>'selectPhotoDetail' OR ${detailFilter})`,
  )
    .bind(
      tenant.id,
      ...(projectRead
        ? [
            String(input.id ?? ""),
            String(Number(input.id)) === String(input.id)
              ? Number(input.id)
              : String(input.id),
          ]
        : []),
    )
    .all<{ collection: string; row_id: string; data: string }>();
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
    const totals = await env.DB.prepare(
      `SELECT CAST(json_extract(data,'$.selectPhotoId') AS TEXT) project,
      SUM(CASE WHEN json_extract(data,'$.type')=0 THEN 1 ELSE 0 END) originals,
      SUM(CASE WHEN json_extract(data,'$.type')=2 THEN 1 ELSE 0 END) retouched,
      SUM(CASE WHEN json_extract(data,'$.isSelected')=1 THEN 1 ELSE 0 END) selected
      FROM desktop_records WHERE tenant_id=? AND collection='selectPhotoDetail' GROUP BY project`,
    )
      .bind(tenant.id)
      .all<Row>();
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
  const repo = new DesktopRepository(state);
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
  const statements: Statement[] = [
    env.DB.prepare(
      "INSERT OR REPLACE INTO desktop_commits(tenant_id,expected_version) VALUES(?,?)",
    ).bind(tenant.id, tenant.version),
    env.DB.prepare(
      "UPDATE tenants SET home_json=?,version=version+1,published=? WHERE id=? AND version=?",
    ).bind(
      JSON.stringify(home),
      Number(repo.state.profile.isOpen ?? tenant.published),
      tenant.id,
      tenant.version,
    ),
  ];
  for (const [key, data] of records) {
    if (stored.get(key) === data) continue;
    const separator = key.indexOf("/");
    statements.push(
      env.DB.prepare(
        "INSERT INTO desktop_records(tenant_id,collection,row_id,data) VALUES(?,?,?,?) ON CONFLICT(tenant_id,collection,row_id) DO UPDATE SET data=excluded.data",
      ).bind(
        tenant.id,
        key.slice(0, separator),
        key.slice(separator + 1),
        data,
      ),
    );
  }
  const deleted = new Map<string, string[]>();
  for (const key of stored.keys()) {
    if (records.has(key)) continue;
    const separator = key.indexOf("/"),
      collection = key.slice(0, separator);
    const ids = deleted.get(collection) || [];
    ids.push(key.slice(separator + 1));
    deleted.set(collection, ids);
  }
  for (const [collection, ids] of deleted)
    statements.push(
      env.DB.prepare(
        "DELETE FROM desktop_records WHERE tenant_id=? AND collection=? AND row_id IN (SELECT value FROM json_each(?))",
      ).bind(tenant.id, collection, JSON.stringify(ids)),
    );
  requireValue(statements.length <= 64, "单次最多修改50条记录，请分批操作");
  try {
    await env.DB.batch(statements);
  } catch (error) {
    const reason =
      String(error) + (error instanceof Error ? String(error.cause) : "");
    if (reason.includes("DESKTOP_VERSION_CONFLICT"))
      throw new ApiError(409, "VERSION_CONFLICT", "内容已更新，请刷新后重试");
    throw error;
  }
}
