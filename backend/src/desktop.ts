import {sha} from "./crypto";
import {workCode} from "./home-code";
import {loadWork} from "./portfolio-store";
import {reminderStatements, reminderTime} from "./reminder-events";
import {selectionShare, changeSelectionStatus, reopenSelection, validateSelectionSettings} from "./selection";
import { navigationMenus } from "../../src/domain/navigation";
import {requireTemplateAccess} from "./template-access";
import {
  watermarkSettings,
  validateWatermark,
  requireWatermarkMember,
} from "./watermark";
import { desktopEndpoints } from "./desktop-endpoints";
import {
  ApiError,
  requireValue,
  text,
  type Env,
  type HomePage,
  type Tenant,
} from "./types";
import { createDesktopContract } from "./desktop-contract";
import {
  commitDesktop,
  desktopTables,
  loadDesktop,
  pageInput,
  type DesktopRepository,
  type Row,
} from "./desktop-store";
import { templateCatalog } from "./templates";
import { visitorReport } from "./visitors";
import { workDisplay } from "../../src/domain/work-display";
import { setWorkPassword } from "./work-password";
import { normalizeContactPhones } from "../../src/domain/profile";
import { observe } from "./observation";
import { desktopMembershipPlans, desktopStoragePlans } from "./desktop-membership";
import { membershipHome } from "./membership";
import { membershipLabel } from "../../src/domain/membership";

const GiB = 1024 ** 3;
const reads =
  /^(get|query|pageList|list|statusTotal|currentLogin\/use$|homeChild1$)/;
const unavailable = new Set([
  "staff/login",
  "staff/getCurrentLogin",
  "user/sendPhoneVerificationCode",
  "pay/wxPcPay",
  "pay/aliPcPay",
  "pay/queryWxOrder",
  "pay/queryAliOrder",
  "member/upgradeCountV2",

  "user/enterUserManagePage",
]);

function configRow(key: string, value: unknown, collectionId?: unknown) {
  return {
    id: `${key}:${collectionId ?? ""}`,
    configKey: key,
    configValue: String(value),
    collectionId: collectionId ?? null,
  };
}
function address(value: string) {
  try {
    const url = new URL(value);
    url.search = "";
    url.hash = "";
    return url.href;
  } catch {
    return value;
  }
}

async function validateMedia(
  env: Env,
  tenant: Tenant,
  input: Row,
  home: HomePage,
) {
  const allowed = new Set<string>();
  const addExisting = (value: unknown): void => {
    if (typeof value === "string" && /^https?:\/\//.test(value))
      allowed.add(address(value));
    else if (Array.isArray(value)) value.forEach(addExisting);
    else if (value && typeof value === "object")
      Object.values(value).forEach(addExisting);
  };
  addExisting(home);
  const urls = new Set<string>();
  const visit = (value: unknown, key = ""): void => {
    if (
      typeof value === "string" &&
      value &&
      /^(url|picUrl|coverUrl|cutUrl|logoUrl|imageUrl|videoUrl|poster|cover|images)$/.test(
        key,
      )
    )
      urls.add(address(value));
    else if (Array.isArray(value)) value.forEach((item) => visit(item, key));
    else if (value && typeof value === "object")
      for (const [name, item] of Object.entries(value)) visit(item, name);
  };
  visit(input);
  for (const url of urls) {
    if (allowed.has(url)) continue;
    const upload = await env.DB.prepare(
      "SELECT id FROM uploads WHERE tenant_id=? AND status='complete' AND released_at IS NULL AND url=?",
    )
      .bind(tenant.id, url)
      .first();
    requireValue(upload, "图片或视频必须来自本账号已确认的上传，请重新上传");
  }
}

function categories(
  rows: Row[],
  parentId: string | number = 0,
  ancestors = new Set<string>(),
): HomePage["categories"] {
  return rows
    .filter((row) => String(row.parentId || 0) === String(parentId))
    .map((row) => {
      requireValue(!ancestors.has(String(row.id)), "分类不能循环嵌套");
      return {
        id: String(row.id),
        name: row.name,
        cover: row.coverUrl || "",
        collectionId: String(row.collectionId || 1),
        children: categories(
          rows,
          row.id,
          new Set([...ancestors, String(row.id)]),
        ),
      };
    });
}

function syncHome(
  repo: DesktopRepository,
  home: HomePage,
  table: string,
  input: Row,
) {
  if (table === "homeBasic") {
    const profile = repo.state.profile;
    home.name = text(profile.name || profile.homeName, "工作室名称", 100);
    home.synopsis = String(profile.intro || "");
    home.logo = profile.logoUrl || "";
    home.phone = normalizeContactPhones(
      Array.isArray(profile.phone)
        ? profile.phone
        : String(profile.phone || "").split(","),
    );
    home.wechat = profile.wechat || "";
    home.address = profile.address || "";
  }
  if (table === "opus") {
    home.works = repo.rows("opus").map((row) => {
      const previous = home.works.find((work) => work.id === String(row.id));
      const media = (row.opusDetailsInfos || []).map(
        (item: Row, index: number) => ({
          id: String(item.id ?? `${row.id}-${index}`),
          url: item.url,
          type: Number(item.type ?? 0) as 0 | 1 | 2,
          isCover: Number(item.isCover) === 1,
          aspectRatio: item.aspectRatio,
        }),
      );
      const images = media
        .filter((item: Row) => item.type === 0)
        .map((item: Row) => item.url);
      const video = media.find((item: Row) => item.type === 1);
      const associations = row.opusClassifyInfo || [];
      const work: HomePage["works"][number] = {
        ...previous,
        id: String(row.id),
        name: text(row.name, "作品名称", 100),
        description: String(row.describe ?? row.description ?? ""),
        cover: row.coverUrl || images[0] || "",
        cutCover: row.cutUrl || "",
        coverAspectRatio: row.coverAspectRatio,
        collectionId: String(row.collectionId || 1),
        categoryId: String(associations[0]?.classifyId || ""),
        categoryIds: associations.map((item: Row) => String(item.classifyId)),
        categoryNames: associations.map(
          (item: Row) => item.opusClassifyName || "",
        ),
        images,
        picTotal: images.length,
        videoUrl: video?.url,
        onlyHaveVideo: !!video,
        published: Number(row.isOpen ?? 0) === 0,
        pinned: Number(row.isTop) === 1,
        date: row.showCreateTime || previous?.date || "",
        detail: {
          ...previous?.detail,
          layout: Number(row.picLayout || 0) as 0 | 1 | 2,
          showHeader: true,
          imageSavingAllowed: Number(row.isAllowSave ?? 1) === 0,
          showCreatedAt: Number(row.isShowCreateTime ?? 0) === 0,
          showViewCount: true,
          viewCount: previous?.detail?.viewCount || 0,
          shareHomeVisible: true,
          media,
        },
      };
      requireValue([0, 1, 2].includes(work.detail!.layout), "图片布局无效");
      if (String(input.id) === String(row.id) || input.id === undefined) {
        if (input.password !== undefined)
          setWorkPassword(home, work, input.password || null);
      }
      delete row.password;
      delete row.passWord;
      return work;
    });
  }
  if (table === "opusClassify")
    home.categories = categories(repo.rows("opusClassify"));
  if (table === "servicePackageClassify")
    home.serviceCategories = repo.rows(table).map((row) => ({
      id: String(row.id),
      name: row.name,
      cover: row.coverUrl || "",
    }));
  if (table === "servicePackage") {
    home.services = repo.rows(table).map((row) => {
      const previous = home.services.find(
        (service) => service.id === String(row.id),
      );
      const images = (row.servicePackagePics || []).map(
        (item: Row) => item.url,
      );
      requireValue(
        images.length > 0 && images.length <= 20,
        "套餐需包含1至20张图片",
      );
      for (const key of ["amount", "deposit"])
        requireValue(
          row[key] == null ||
            (typeof row[key] === "number" &&
              Number.isFinite(row[key]) &&
              row[key] >= 0 && row[key]<=Number.MAX_SAFE_INTEGER/100 && Math.abs(row[key]*100-Math.round(row[key]*100))<0.000001),
          "套餐金额无效",
        );
      return {
        ...previous,
        id: String(row.id),
        name: text(row.name, "套餐名称", 100),
        amount: row.amount ?? null,
        deposit: row.deposit ?? null,
        description: row.serviceDetails || "",
        tips: row.tips || "",
        images,
        cover:
          (row.servicePackagePics || []).find(
            (item: Row) => Number(item.isCover) === 1,
          )?.url ||
          images[0] ||
          "",
        categoryIds: (row.servicePackageClassifyIds || []).map(String),
        published: Number(row.isOpen ?? 1) === 1,
        createdAt: previous?.createdAt || Math.floor(Date.now() / 1000),
      };
    });
  }
  if (table === "homeCoverVideo") {
    home.covers = repo
      .rows(table)
      .filter((row) => Number(row.type || 0) === 0)
      .map((row) => row.url);
    home.coverVideo =
      repo.rows(table).find((row) => Number(row.type) === 1)?.url || "";
    home.videoUrl =
      repo.rows(table).find((row) => Number(row.type) === 2)?.url || "";
  }
  if (table === "imageText") {
    const row = repo.rows(table)[0] || {};
    home.brandIntroduction = {
      ...home.brandIntroduction,
      cover: row.imageUrl || "",
      title: row.title || "品牌介绍",
      subtitle: row.subtitle || "",
      synopsis: row.content || "",
      images: row.images || home.brandIntroduction?.images || [],
    };
  }
  if (table === "navigationMenu") {
    const rows = repo.rows(table),
      previous = navigationMenus(home);
    for (const menu of previous.filter((menu) => menu.fixed))
      requireValue(
        rows.some(
          (row) => String(row.id) === menu.id && Number(row.isEnabled) === 0,
        ),
        "首页和默认作品菜单必须保留",
      );
    const kinds = { 1: "home", 2: "works", 3: "about", 4: "services" } as const;
    home.menus = rows.map((row) => {
      requireValue([1, 2, 3, 4].includes(Number(row.menuType)), "菜单类型无效");
      const existing = previous.find((menu) => menu.id === String(row.id));
      requireValue(
        !existing ||
          kinds[Number(row.menuType) as keyof typeof kinds] === existing.kind,
        "菜单类型不能修改",
      );
      return {
        id: String(row.id),
        kind: kinds[Number(row.menuType) as keyof typeof kinds],
        name: text(row.name, "菜单名称", 5),
        collectionId: row.collectionId ? String(row.collectionId) : undefined,
        enabled: Number(row.isEnabled) === 0,
        fixed: existing?.fixed || false,
        orderNumber: Number(row.orderNumber || 0),
      };
    });
    requireValue(
      home.menus.filter((menu) => menu.enabled).length <= 5,
      "最多启用5个菜单",
    );
    home.workTitle =
      home.menus.find((menu) => menu.kind === "works")?.name || home.workTitle;
    home.serviceTitle =
      home.menus.find((menu) => menu.kind === "services")?.name ||
      home.serviceTitle;
  }
  if (table === "config") {
    const display = workDisplay(home);
    for (const row of repo
      .rows("userConfig")
      .filter((row) => !row.collectionId || String(row.collectionId) === "1")) {
      const value = Number(row.configValue);
      if (row.configKey === "opus_layout") {
        requireValue([0, 1, 2, 3, 4].includes(value), "作品布局无效");
        display.layoutType = value as typeof display.layoutType;
      }
      if (row.configKey === "classify_style") {
        requireValue([0, 1].includes(value), "分类样式无效");
        display.classifyStyle = value as 0 | 1;
      }
      if (row.configKey === "opus_show_position") {
        requireValue([0, 1, 2].includes(value), "名称位置无效");
        display.opusShowPosition = value as 0 | 1 | 2;
        home.showWorkNames = value !== 2;
      }
      if (row.configKey === "opus_classify_show_all")
        display.hideAll = value === 1;
      if (row.configKey === "opus_show_headers")
        display.showHeaders = value === 1;
      if (row.configKey === "service_package_sort") {
        requireValue([0, 1, 2, 3].includes(value), "套餐排序无效");
        home.serviceSort = value as 0 | 1 | 2 | 3;
      }
    }
    home.workDisplay = display;
  }
}

export async function desktopRequest(
  env: Env,
  tenant: Tenant,
  path: string,
  input: Row,
  method: string,
) {
  if (!desktopEndpoints.has(path))
    throw new ApiError(404, "NOT_FOUND", "接口不存在");
  const [table, action = ""] = path.split("/");
  requireValue(
    method === "POST" ||
      (method === "GET" &&
        (reads.test(action) || path === "template/currentLogin/use")),
    "此操作需要POST请求",
  );
  pageInput(input);
  if (path === "user/genShareQrCode") {
    requireValue(Number(input.bizType) === 1, "暂不支持此类型的分享码");
    const params = new URLSearchParams(String(input.id || ""));
    requireValue([...params.keys()].every(key => ["i", "u"].includes(key)) && params.getAll("i").length === 1 && params.getAll("u").length === 1, "作品分享参数无效");
    requireValue(params.get("u") === tenant.id, "只能生成当前账号的作品分享码");
    const id = text(params.get("i"), "作品编号", 100);
    const entry = await loadWork(env.DB, tenant.id, id);
    if (!entry) throw new ApiError(404, "WORK_NOT_FOUND", "作品不存在或已删除");
    requireValue(entry.work.published !== false, "请先公开作品再生成分享码");
    const code = await workCode(env, tenant, id);
    return {code: 200, data: `data:${code.contentType};base64,${code.imageBase64}`, path: code.path, msg: "作品分享码已生成"};
  }
  if (unavailable.has(path))
    throw new ApiError(
      503,
      "DESKTOP_CAPABILITY_UNAVAILABLE",
      "此功能尚未配置，暂不可用",
    );
  if (/^pay\//.test(path)) throw new ApiError(404, "NOT_FOUND", "接口不存在");
  if (path === "selectPhoto/generateQrCode") {
    const share = await selectionShare(env, tenant, text(String(input.id || ""), "项目编号", 100));
    return {code: 200, data: share.imageUrl, shareUrl: share.shareUrl, path: share.path, imageError: share.imageError, msg: "分享入口已生成"};
  }
  if (path === "selectPhoto/reopen") {
    requireValue(typeof input.preserveSelected === "boolean", "请选择是否保留选片结果");
    await reopenSelection(env, tenant, String(input.id), input.preserveSelected);
    return {code: 200, data: true, msg: "已重新开放选片"};
  }
  if (path === "selectPhoto/updateStatus") {
    await changeSelectionStatus(env, tenant, String(input.id), {status: Number(input.status)});
    return {code: 200, data: true, msg: "状态已更新"};
  }
  const home = JSON.parse(tenant.home_json) as HomePage;
  const profile = {
    id: tenant.id,
    userId: tenant.id,
    name: home.name,
    nickName: home.name,
    homeName: home.name,
    logo: home.logo,
    logoUrl: home.logo,
    headPic: home.logo,
    phone: home.phone,
    contactMobile: Array.isArray(home.phone) ? home.phone.join(",") : home.phone,
    wechat: home.wechat,
    wechatNumber: home.wechat,
    intro: home.synopsis,
    synopsis: home.synopsis,
    address: home.address,
    isOpen: tenant.published,
  };
  const reply = (data: unknown) => ({ code: 200, data, msg: "操作成功" });
  if (["user/getCurrentLogin", "homeBasic/getCurrentLogin"].includes(path)) {
    const extra = await env.DB.prepare(
      "SELECT (business_settings->'$profile'->0)::text data FROM tenants WHERE id=?",
    )
      .bind(tenant.id)
      .first<{ data: string }>();
    return reply({ ...(extra?.data ? JSON.parse(extra.data) : {}), ...profile });
  }
  if (path === "staff/getMenuInfos")
    return reply({
      isMasterAccount: true,
      menuInfos: [],
      menuList: [],
      postInfo: { name: "主账号" },
    });
  if (path === "capacity/getCurrentLogin") {
    const used = tenant.used_bytes / GiB,
      total = tenant.quota_bytes / GiB,
      remaining =
        (tenant.quota_bytes - tenant.used_bytes - tenant.reserved_bytes) / GiB;
    return reply({
      usedStorage: used,
      usableStorage: total,
      baseStorage: Math.min(total, {basic:20,advanced:40,professional:60,team:100}[tenant.plan]),
      surplusStorage: remaining,
      servicePackStorage: Math.max(0, total - {basic:20,advanced:40,professional:60,team:100}[tenant.plan]),
      totalCapacity: total,
      useCapacity: used,
      usedCapacity: used,
      surplusCapacity: remaining,
      storageTotal: total,
      storageUsed: used,
      permanentCapacity: total,
      temporaryCapacity: 0,
      localOnly: false,
      reservedBytes: tenant.reserved_bytes,
    });
  }
  if (path === "member/homeV2") return reply(desktopMembershipPlans);
  if (path === "home/homeChild1") {
    const membership = membershipHome(tenant);
    const stats = await visitorReport(
      env,
      tenant,
      new URL("https://desktop.local/?pageSize=1"),
    );
    const level =
      membership.memberStatus === 0
        ? 1
        : membership.memberStatus === 5
          ? 5
          : { basic: 2, advanced: 3, professional: 4, team: 6 }[tenant.plan];
    return reply({
      ...profile,
      memberStatus: level,
      dueDays: 0,
      duePopShow: 0,
      memberInfo: {
        memberLevelId: { basic: 1, advanced: 2, professional: 3, team: 4 }[
          tenant.plan
        ],
        status: level === 1 || level === 5 ? 0 : 1,
        startTime: "",
        endTime: membership.membershipExpiresAt || "",
        htMemberLevelInfo: {
          name: membershipLabel(tenant.plan, { memberStatus: 1 }).replace(/会员$/, ""),
        },
      },
      allPageView: stats.totalVisits,
      todayPageView: stats.todayVisits,
      todayVisitorCount: stats.todaySeeVisitor,
      totalVisitorCount: stats.visitorTotal,
    });
  }
  if (path === "opusWatermarkSet/getCurrentLogin") {
    const config = watermarkSettings(home);
    return reply({
      id: 1,
      content: config.content,
      onOff: config.enabled ? 1 : 0,
      spreadType: config.distribution,
      transparency: config.transparency,
      watermarkType: 0,
    });
  }
  if (path === "servicePack/list") return reply(desktopStoragePlans);
  if (path === "file/getTemSecretKey")
    return reply({
      timeStamp: Date.now(),
      uploadMode: "signed-form",
      localOnly: false,
    });
  if (["userAppVersionRecord/add", "errorLog/add"].includes(path)) {
    observe(env, "info", "desktop.client.event", {
      tenantId: tenant.id,
      eventType: table,
    });
    return reply(true);
  }
  if (path.startsWith("uploadFlowStorageRecord/")) return reply(true); // 用量由上传确认事务结算，兼容客户端重复记账通知。
  if (path === "template/pageList")
    return reply({
      items: templateCatalog.map((item) => ({
        ...item,
        picUrl: item.imageUrl,
        recomRatio: item.recommendedRatio,
      })),
      total: templateCatalog.length,
    });
  if (
    ["template/currentLogin/use", "template/getHomeConfigById"].includes(path)
  ) {
    const item = templateCatalog.find(
      (item) =>
        item.id ===
        Number(path.endsWith("getHomeConfigById") ? input.id : home.templateId),
    );
    requireValue(item, "模板不存在");
    if (path.endsWith("getHomeConfigById"))
      return reply([
        {id: 1, type: 1, uploadTotal: home.covers.length},
        {id: 2, type: 2, uploadTotal: home.works.length},
        {id: 3, type: 3, uploadTotal: home.services.length},
        {id: 4, type: 4, uploadTotal: home.videoUrl ? 1 : 0},
        {id: 5, type: 5, uploadTotal: Math.round([home.name, home.logo, home.phone, home.wechat, home.address, home.synopsis].filter(Boolean).length / 6 * 100)},
      ]);
    const templateInfo = { ...item, recomRatio: item.recommendedRatio, homeConfig: "{}" };
    return reply({ id: item.id, templateId: item.id, templateInfo });
  }
  const canonicalConfigs: Record<string, [string, unknown]> = {
    "config/queryUserLayoutType": ["opus_layout", workDisplay(home).layoutType],
    "config/queryUserClassifyStyle": [
      "classify_style",
      workDisplay(home).classifyStyle,
    ],
    "config/queryOpusShowPosition": [
      "opus_show_position",
      workDisplay(home).opusShowPosition,
    ],
    "config/queryUserShowHeaders": [
      "opus_show_headers",
      workDisplay(home).showHeaders ? 1 : 0,
    ],
    "config/queryOpusClassifyShowAll": [
      "opus_classify_show_all",
      workDisplay(home).hideAll ? 1 : 0,
    ],
    "config/queryUserPackageSort": [
      "service_package_sort",
      home.serviceSort || 0,
    ],
  };
  if (
    canonicalConfigs[path] &&
    (!input.collectionId || String(input.collectionId) === "1")
  )
    return reply(configRow(...canonicalConfigs[path]));
  if (
    !desktopTables.has(table) &&
    ![
      "homeBasic",
      "card",
      "config",
      "template",
      "opusGeneralSet",
      "opusWatermarkSet",
      "scheduleSetting",
      "customerStorage",
    ].includes(table)
  )
    throw new ApiError(404, "NOT_FOUND", "接口不存在");
  if (
    table === "homeBasic" &&
    input.homeName !== undefined &&
    input.name === undefined
  )
    input = { ...input, name: input.homeName };
  if (table === "homeBasic" && !reads.test(action))
    input = {
      ...input,
      ...(input.synopsis !== undefined ? {intro: input.synopsis} : {}),
      ...(input.contactMobile !== undefined ? {phone: input.contactMobile} : {}),
      ...(input.wechatNumber !== undefined ? {wechat: input.wechatNumber} : {}),
    };
  if (table === "imageText" && !reads.test(action))
    input = {
      ...input,
      ...(input.synopsis !== undefined ? {content: input.synopsis} : {}),
      ...(input.coverImage !== undefined ? {imageUrl: input.coverCutImage || input.coverImage} : {}),
      ...(Array.isArray(input.imageTextDetailsInfos) ? {images: input.imageTextDetailsInfos.map((item: Row) => item.url)} : {}),
    };
  const loaded = await loadDesktop(env, tenant, table, {
    ...input,
    __action: action,
  });
  const { repo, stored, baseline } = loaded;
  if (
    ["opus", "servicePackage"].includes(table) &&
    ["add", "edit"].includes(action)
  ) {
    requireValue(
      typeof input.name === "string" && input.name.trim(),
      "请输入名称",
    );
    if (table === "servicePackage" && tenant.plan === "basic")
      throw new ApiError(
        403,
        "SERVICE_PLAN_REQUIRED",
        "当前套餐不支持服务套餐",
      );
  }
  if (
    [
      "opus",
      "homeBasic",
      "servicePackage",
      "selectPhoto",
      "imageText",
      "homeCoverVideo",
      "card",
      "opusWatermarkSet",
    ].includes(table) &&
    !reads.test(action)
  )
    await validateMedia(env, tenant, input, home);
  input = JSON.parse(
    JSON.stringify(input, (key, value) => {
      if (
        typeof value !== "string" ||
        !/^(url|picUrl|coverUrl|cutUrl|logoUrl|imageUrl|videoUrl|poster|cover|images)$/.test(
          key,
        ) ||
        !/[?&](?:q-signature|of_thumb|of_preview)=/.test(value)
      )
        return value;
      const url = new URL(value);
      for (const name of [...url.searchParams.keys()])
        if (name.startsWith("q-") || ["sign", "t", "of_thumb", "of_preview"].includes(name)) url.searchParams.delete(name);
      return url.href;
    }),
  );
  if (
    [
      "edit",
      "editV2",
      "updateStatus",
      "updateSortSetting",
      "updateTriggerProtect",
      "updateVideoCoverUrl",
      "top",
      "setDefault",
    ].includes(action)
  )
    if (desktopTables.has(table))
      requireValue(
        repo
          .rows(table)
          .some(
            (row) => String(row.id) === String(input.id ?? input.param?.id),
          ),
        "记录不存在或不属于当前账号",
      );
  if (
    ["getById", "getByIdV2", "getByIdPage"].includes(action) &&
    desktopTables.has(table)
  )
    requireValue(
      repo.rows(table).some((row) => String(row.id) === String(input.id)),
      "记录不存在或不属于当前账号",
    );
  if (table === "userCustomer" && ["add", "edit"].includes(action)) {
    requireValue(
      input.storageBalance === undefined && input.balance === undefined,
      "余额请通过储值记账接口修改",
    );
  }
  if (table === "selectPhoto") {
    if (["add", "edit"].includes(action)) {
      const previous = repo.rows("selectPhoto").find(row => String(row.id) === String(input.id));
      if (Number(input.passwordAccessSwitch ?? previous?.passwordAccessSwitch) === 0 && !(input.password ?? previous?.password) && !previous?.password)
        input.password = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, "0");
      const normalized = validateSelectionSettings({passwordAccessSwitch: 1, ...previous, ...input});
      for (const key of Object.keys(input)) input[key] = normalized[key];
      for (const key of ["status", "selectionRound", "selectedTotal", "addPhotoAmountTotal", "oriPicTotal", "jxPicTotal", "__oriPicTotal", "__jxPicTotal", "__selectedTotal", "selectPhotoDetails", "selectPhotoDetailInfos", "createTime", "updateTime"])
        delete input[key];
    }
    if (action === "uploadSelectPhotoDetail") {
      const items = input.items ??
        input.details ??
        input.selectPhotoDetails ?? [input];
      requireValue(
        Array.isArray(items) && items.length > 0 && items.length <= 50,
        "每批支持1至50张照片",
      );
      for (const row of items)
        requireValue(
          repo
            .rows("selectPhoto")
            .some(
              (project) => String(project.id) === String(row.selectPhotoId),
            ),
          "选片项目不存在",
        );
    }
    if (["add", "edit"].includes(action) && input.name !== undefined)
      text(input.name, "项目名称", 100);
    if (action === "updateStatus")
      requireValue(
        [1, 2, 3, 4, 5].includes(Number(input.status)),
        "选片状态无效",
      );
  }
  if (
    table === "opusClassify" &&
    ["add", "edit"].includes(action) &&
    input.parentId
  ) {
    requireValue(
      String(input.parentId) !== String(input.id) &&
        repo
          .rows(table)
          .some(
            (row) => String(row.id) === String(input.parentId) && !row.parentId,
          ),
      "父分类不存在或层级无效",
    );
  }
  if (table === "navigationMenu" && !reads.test(action)) {
    const current = repo
      .rows(table)
      .find((row) => String(row.id) === String(input.id));
    const proposed = { ...current, ...input };
    if (
      Number(proposed.menuType) === 4 &&
      Number(proposed.isEnabled) === 0 &&
      tenant.plan === "basic"
    )
      throw new ApiError(
        403,
        "SERVICE_PLAN_REQUIRED",
        "当前套餐不支持套餐菜单",
      );
    if (
      Number(proposed.menuType) === 2 &&
      Number(proposed.isFixed) === 1 &&
      !["professional", "team"].includes(tenant.plan)
    )
      throw new ApiError(
        403,
        "MENU_PLAN_REQUIRED",
        "当前套餐不支持自定义作品菜单",
      );
  }
  if (table === "opusWatermarkSet" && ["add", "edit"].includes(action)) {
    requireWatermarkMember(tenant);
    requireValue(
      Number(input.watermarkType || 0) === 0,
      "图片水印尚未配置，请使用文字水印",
    );
    const previous = watermarkSettings(home);
    loaded.home.watermark = validateWatermark({
      enabled:
        input.onOff === undefined
          ? previous.enabled
          : Number(input.onOff) === 1,
      content: input.content ?? previous.content,
      distribution: Number(input.spreadType ?? previous.distribution),
      transparency: Number(input.transparency ?? previous.transparency),
    });
  }
  let result;
  if (table === "customerStorage") {
    requireValue(["recharge", "consumption"].includes(action), "储值操作无效");
    const customer = repo
      .rows("userCustomer")
      .find((row) => String(row.id) === String(input.customerId));
    requireValue(customer, "客户不存在或不属于当前账号");
    const amount = input.amount;
    requireValue(
      typeof amount === "number" &&
        Number.isFinite(amount) &&
        amount > 0 &&
        amount <= 999999999999.99,
      "金额无效",
    );
    const cents = Math.round(amount * 100);
    requireValue(
      Number.isSafeInteger(cents) && cents / 100 === amount,
      "金额最多保留两位小数",
    );
    const requestKey =
      input.requestKey === undefined
        ? crypto.randomUUID()
        : text(input.requestKey, "请求标识", 100);
    const existing = repo
      .rows("customerLedger")
      .find((row) => row.requestKey === requestKey);
    if (existing) {
      requireValue(
        String(existing.customerId) === String(customer.id) &&
          existing.action === action &&
          existing.cents === cents,
        "同一请求标识不能用于不同交易",
      );
      return reply(existing);
    }
    if (action === "recharge")
      requireValue(
        [1, 2, 3, 4, 5].includes(Number(input.paymentMethod)),
        "收款方式无效",
      );
    else text(input.consumptionItem, "消费项目", 500);
    const balance = Math.round(Number(customer.storageBalance || 0) * 100);
    const next = balance + (action === "recharge" ? cents : -cents);
    requireValue(Number.isSafeInteger(next) && next >= 0, "储值余额不足");
    repo.upsert("userCustomer", { ...customer, storageBalance: next / 100 });
    const record = repo.upsert("customerLedger", {
      customerId: customer.id,
      action,
      cents,
      amount,
      requestKey,
      paymentMethod: input.paymentMethod ?? null,
      remark: String(input.remark || input.consumptionItem || ""),
      storageBalance: next / 100,
    });
    await commitDesktop(env, tenant, repo, stored, loaded.home);
    return reply(record);
  }
  if (path === "template/currentLogin/useEdit") {
    const id = Number(input.templateId ?? input.id);
    const template = templateCatalog.find((item) => item.id === id);
    requireValue(template, "模板不存在");
    requireTemplateAccess(tenant, template);
    loaded.home.templateId = id as HomePage["templateId"];
    repo.save();
    result = reply(true);
  } else if (path === "opus/updateVideoCoverUrl") {
    const row = repo
      .rows("opus")
      .find((row) => String(row.id) === String(input.id))!;
    result = reply(
      repo.upsert("opus", {
        ...row,
        coverUrl: input.coverUrl ?? input.videoCoverUrl,
      }),
    );
  } else {
    try {
      result = await createDesktopContract(repo)(path, { data: input });
    } catch (error) {
      throw new ApiError(
        400,
        "INVALID_DESKTOP_REQUEST",
        error instanceof Error ? error.message : String(error),
      );
    }
  }
  if (repo.dirty || JSON.stringify(repo.state) !== baseline) {
    try {
      syncHome(repo, loaded.home, table, input);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        400,
        "INVALID_DESKTOP_REQUEST",
        error instanceof Error ? error.message : "参数无效",
      );
    }
    const events = [];
    if (table === "selectPhoto" && action === "remove") {
      const previous = JSON.parse(baseline).tables.selectPhoto || [];
      const removed = previous.filter((row: Row) => !repo.rows("selectPhoto").some(item => String(item.id) === String(row.id))).map((row: Row) => String(row.id));
      events.push(
        env.DB.prepare("DELETE FROM selection_links WHERE tenant_id=? AND project_id IN(SELECT jsonb_array_elements_text(?::jsonb))").bind(tenant.id, JSON.stringify(removed)),
        env.DB.prepare("DELETE FROM selection_submissions WHERE tenant_id=? AND project_id IN(SELECT jsonb_array_elements_text(?::jsonb))").bind(tenant.id, JSON.stringify(removed)),
      );
    }
    if (table === "onlineBooking") {
      const previous = JSON.parse(baseline).tables.onlineBooking || [];
      for (const row of repo.rows("onlineBooking")) {
        const old = previous.find((item: Row) => String(item.id) === String(row.id));
        if (JSON.stringify(old) === JSON.stringify(row)) continue;
        events.push(...reminderStatements(env, tenant.id, "booking", `booking:${row.id}:${await sha(JSON.stringify(row))}`, {
          title: old ? "预约信息更新" : "收到新预约", subject: row.servicePackageName || row.name || "摄影预约", actor: row.customerName || "客户",
          detail: `${row.customerName || "客户"} ${row.startTime || ""}，请查看预约详情`, status: old ? "已更新" : "待处理", time: reminderTime(), page: "/pages/home/index?tab=schedule",
        }));
      }
      const removed = previous.filter((row: Row) => !repo.rows("onlineBooking").some(item => String(item.id) === String(row.id)));
      if (removed.length) events.push(...reminderStatements(env, tenant.id, "booking", `booking-removed:${tenant.version}`, {
        title: "预约已取消", subject: "摄影预约", detail: `${removed.length}条预约已取消，请查看最新档期。`, status: "已取消", time: reminderTime(), page: "/pages/home/index?tab=schedule",
      }));
    }
    await commitDesktop(env, tenant, repo, stored, loaded.home, events);
  }
  if (table === "opus")
    return JSON.parse(
      JSON.stringify(result, (key, value) =>
        ["password", "passWord", "accessPasswordHash"].includes(key)
          ? undefined
          : value,
      ),
    );
  return result;
}
