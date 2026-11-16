import type { HomePage, Work, ServicePackage } from "../../src/types/home";

import { ApiError } from "./types";

type Json = Record<string, any>;
const appearanceKeys = new Set([
  "templateId",
  "showWorkNames",
  "workTitle",
  "serviceTitle",
  "workDefaults",
  "watermark",
  "watermarkSuffix",
  "serviceSort",
  "showAllCategories",
  "previewWorkLimit",
  "workDisplay",
  "serviceCategories",
  "servicePackagesEnabled",
  "workListMemberActive",
]);
const heroKeys = new Set([
  "covers",
  "coverVideo",
  "videoUrl",
  "videoPoster",
  "shareCover",
  "brandIntroduction",
]);
const splitKeys = new Set([
  "works",
  "services",
  "categories",
  "menus",
  "memberStatus",
  "membershipExpiresAt",
]);
const workKeys = new Set([
  "id",
  "name",
  "description",
  "collectionId",
  "published",
  "pinned",
  "requestKey",
  "accessPasswordHash",
  "images",
  "detail",
  "categoryIds",
  "categoryOrder",
]);
const serviceKeys = new Set(["id", "name", "amount", "deposit", "published"]);
function extras(input: Json, excluded: Set<string>) {
  return Object.fromEntries(
    Object.entries(input).filter(([key]) => !excluded.has(key)),
  );
}
function shaped(input: Json, fields: string[]) {
  return Object.fromEntries(fields.map((key) => [key, input[key]]));
}
function epoch(value: unknown, fallback: number) {
  const stamp = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(stamp) ? Math.floor(stamp / 1000) : fallback;
}

export interface HomeRecords {
  settings: Json;
  works: Json[];
  media: Json[];
  links: Json[];
  services: Json[];
}

export function attachUploadReferences(records: HomeRecords, uploads: Json[]) {
  const released = uploads.filter((upload) => upload.released_at != null);
  if (released.length) {
    const content = JSON.stringify(records);
    if (released.some((upload) => content.includes(upload.id)))
      throw new ApiError(410, "MEDIA_RELEASED", "上传文件已回收，请重新选择文件后保存");
  }
  const byPath = new Map(
    uploads
      .filter(
        (upload) => upload.status === "complete" && upload.released_at == null,
      )
      .map((upload) => [upload.object_key, upload]),
  );
  const find = (value: unknown) => {
    if (typeof value !== "string" || !value) return undefined;
    try {
      return byPath.get(
        decodeURIComponent(
          new URL(value, "https://local.invalid").pathname,
        ).replace(/^\//, ""),
      );
    } catch {
      return undefined;
    }
  };
  for (const work of records.works) {
    const upload = find(work.metadata.legacy.cover);
    work.cover_upload_id = upload?.id || null;
    work.cover_object_key = upload?.object_key || null;
  }
  for (const media of records.media) {
    const upload = find(
      media.metadata.role === "image"
        ? media.metadata.value
        : media.metadata.value.url,
    );
    media.upload_id = upload?.id || null;
    media.object_key = upload?.object_key || null;
  }
}

export function encodeHome(
  home: HomePage,
  published: number,
  stamp = Math.floor(Date.now() / 1000),
): HomeRecords {
  const settings: Json = {
    tenant_id: home.id,
    profile: {},
    appearance: {},
    categories: home.categories || [],
    collections: [],
    navigation: home.menus || [],
    hero_media: {},
    published,
    updated_at: stamp,
  };
  for (const [key, value] of Object.entries(home)) {
    if (splitKeys.has(key)) continue;
    (appearanceKeys.has(key)
      ? settings.appearance
      : heroKeys.has(key)
        ? settings.hero_media
        : settings.profile)[key] = value;
  }
  settings.appearance._sourceFields = Object.keys(home);
  if (home.membershipExpiresAt !== undefined)
    settings.profile._membershipExpiresAt = home.membershipExpiresAt;
  const result: HomeRecords = {
    settings,
    works: [],
    media: [],
    links: [],
    services: [],
  };
  for (const [index, raw] of (home.works || []).entries()) {
    const work = raw as Work & { accessPasswordHash?: string };
    const { media: detailMedia, ...display } = work.detail || {};
    const ids = work.categoryIds || (work.categoryId ? [work.categoryId] : []);
    result.works.push({
      tenant_id: home.id,
      id: work.id,
      name: work.name || "",
      description: work.description || "",
      collection_id: work.collectionId ?? null,
      published: Number(work.published !== false),
      pinned: Number(!!work.pinned),
      sort_order: index,
      access_password_hash: work.accessPasswordHash ?? null,
      display_settings: display,
      request_key: work.requestKey ?? null,
      created_at: epoch(work.date, stamp),
      updated_at: epoch(work.updatedAt, stamp),
      metadata: {
        legacy: extras(work, workKeys),
        fields: Object.keys(work),
        categoryIds: ids,
        categoryOrderKeys: Object.keys(work.categoryOrder || {}),
        detailFields: Object.keys(work.detail || {}),
      },
    });
    for (const categoryId of new Set([
      ...ids,
      ...Object.keys(work.categoryOrder || {}),
    ])) {
      result.links.push({
        tenant_id: home.id,
        work_id: work.id,
        category_id: categoryId,
        sort_order: work.categoryOrder?.[categoryId] ?? index,
      });
    }
    for (const [position, url] of (work.images || []).entries()) {
      result.media.push({
        tenant_id: home.id,
        work_id: work.id,
        id: `image/${position}`,
        kind: 0,
        sort_order: position,
        metadata: { role: "image", value: url },
      });
    }
    for (const [position, item] of (detailMedia || []).entries()) {
      const { type, ...value } = item;
      result.media.push({
        tenant_id: home.id,
        work_id: work.id,
        id: `detail/${position}/${item.id}`,
        kind: type ?? 0,
        sort_order: position,
        metadata: { role: "detail", value, typePresent: type !== undefined },
      });
    }
  }
  for (const [index, service] of (home.services || []).entries())
    result.services.push({
      tenant_id: home.id,
      id: service.id,
      name: service.name,
      sort_order: index,
      amount: service.amount,
      deposit: service.deposit ?? null,
      published: Number(service.published !== false),
      metadata: {
        legacy: extras(service, serviceKeys),
        fields: Object.keys(service),
      },
    });
  return result;
}

export function decodeWork(row: Json, media: Json[], links: Json[]): Work {
  const value: Json = {
    ...row.metadata.legacy,
    id: row.id,
    name: row.name,
    description: row.description,
    collectionId: row.collection_id,
    published: !!row.published,
    pinned: !!row.pinned,
    requestKey: row.request_key,
    accessPasswordHash: row.access_password_hash,
    categoryIds: row.metadata.categoryIds,
    categoryOrder: Object.fromEntries(
      row.metadata.categoryOrderKeys.map((id: string) => [
        id,
        Number(links.find((link) => link.category_id === id)?.sort_order ?? 0),
      ]),
    ),
    images: media
      .filter((item) => item.metadata.role === "image")
      .map((item) => item.metadata.value),
    detail: shaped(
      {
        ...row.display_settings,
        media: media
          .filter((item) => item.metadata.role === "detail")
          .map((item) => ({
            ...item.metadata.value,
            ...(item.metadata.typePresent !== false ? { type: item.kind } : {}),
          })),
      },
      row.metadata.detailFields,
    ),
  };
  return shaped(value, row.metadata.fields) as Work;
}

export function decodeService(row: Json): ServicePackage {
  return shaped(
    {
      ...row.metadata.legacy,
      id: row.id,
      name: row.name,
      amount: row.amount === null ? null : Number(row.amount),
      deposit: row.deposit === null ? null : Number(row.deposit),
      published: !!row.published,
    },
    row.metadata.fields,
  ) as ServicePackage;
}

export function decodeHome(
  records: HomeRecords,
  account: {
    member_status?: number | null;
    membership_expires_at?: number | null;
  } = {},
): HomePage {
  const { settings } = records,
    { _sourceFields: fields, ...appearance } = settings.appearance;
  const mediaByWork = new Map<string, Json[]>(),
    linksByWork = new Map<string, Json[]>();
  for (const item of records.media) {
    const rows = mediaByWork.get(item.work_id) || [];
    rows.push(item);
    mediaByWork.set(item.work_id, rows);
  }
  for (const link of records.links) {
    const rows = linksByWork.get(link.work_id) || [];
    rows.push(link);
    linksByWork.set(link.work_id, rows);
  }
  const value = {
    ...settings.profile,
    ...appearance,
    ...settings.hero_media,
    categories: settings.categories,
    menus: settings.navigation,
    memberStatus: account.member_status,
    membershipExpiresAt: account.membership_expires_at
      ? new Date(account.membership_expires_at * 1000)
          .toISOString()
          .replace(/\.000Z$/, "Z")
      : undefined,
    works: records.works.map((work) =>
      decodeWork(
        work,
        mediaByWork.get(work.id) || [],
        linksByWork.get(work.id) || [],
      ),
    ),
    services: records.services.map(decodeService),
  };
  // Preserve the original membership date spelling until the account is changed.
  if (settings.profile._membershipExpiresAt !== undefined) {
    value.membershipExpiresAt = settings.profile._membershipExpiresAt;
    delete value._membershipExpiresAt;
  }
  return shaped(value, fields) as HomePage;
}
