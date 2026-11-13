import {loadPortfolio} from "./portfolio-store";
import {compareSelectionPhotos} from "./selection-order";
import { randomToken, sha } from "./crypto";
import { loadDesktop, commitDesktop, type Row } from "./desktop-store";
import { createDesktopContract } from "./desktop-contract";
import {
  createSelectionCodeService,
  createWechatAccessTokenService,
} from "./home-code";
import { reminderStatements, reminderTime } from "./reminder-events";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type Tenant,
} from "./types";

interface SelectionLink {
  tenant_id: string;
  project_id: string;
  share_key: string;
  created_at: number;
  expires_at: number;
  url_link: string;
}
const projectFields = new Set([
  "name",
  "contact",
  "customerName",
  "serviceItem",
  "optionalTotal",
  "addPhotoAmount",
  "passwordAccessSwitch",
  "password",
  "remarks",
  "noteSwitch",
  "labelSwitch",
  "labelContent",
  "allowDownloadDp",
  "allowDownloadJx",
  "netDiskUrl",
  "extractedCode",
  "sortSetting",
  "sortType",
  "screenshotSwitch",
  "watermarkSwitch",
  "watermarkType",
  "watermarkContent",
  "fontsize",
  "transparency",
]);

async function loadProject(env: Env, tenant: Tenant, id: string) {
  const loaded = await loadDesktop(env, tenant, "selectPhoto", {
    id,
    __action: "getByIdPage",
  });
  const project = loaded.repo
    .rows("selectPhoto")
    .find((row) => String(row.id) === id);
  if (!project)
    throw new ApiError(404, "SELECTION_NOT_FOUND", "选片项目不存在或已删除");
  return { ...loaded, project };
}
function settings(project: Row) {
  return {
    id: String(project.id),
    name: project.name || "选片项目",
    status: Number(project.status || 1),
    optionalTotal: Math.max(0, Number(project.optionalTotal) || 0),
    addPhotoAmount: Math.max(0, Number(project.addPhotoAmount) || 0),
    passwordRequired: Number(project.passwordAccessSwitch) === 0,
    noteEnabled: Number(project.noteSwitch) === 1,
    labelEnabled: Number(project.labelSwitch) === 1,
    labels: String(project.labelContent || "")
      .split(/[;；\n]/)
      .map((value) => value.trim())
      .filter(Boolean),
    remarks: String(project.remarks || ""),
    allowDownloadDp: Number(project.allowDownloadDp || 0),
    allowDownloadJx: Number(project.allowDownloadJx || 0),
    screenshotAllowed: Number(project.screenshotSwitch ?? 1) === 1,
    watermark: Number(project.watermarkSwitch) === 1 ? {
      type: Number(project.watermarkType || 1), content: String(project.watermarkContent || ""),
      size: Math.max(0, Math.min(100, Number(project.fontsize ?? 50))),
      opacity: Math.max(0, Math.min(100, Number(project.transparency) || 0)) / 100,
    } : null,
    revision: String(project.updateTime || project.createTime || ""),
    round: String(project.selectionRound || ""),
  };
}
export async function selectionList(env: Env, tenant: Tenant, url: URL) {
  const page = Number(url.searchParams.get("page") || 1);
  requireValue(
    Number.isSafeInteger(page) && page > 0 && page <= 10000,
    "页码无效",
  );
  const { repo } = await loadDesktop(env, tenant, "selectPhoto", {
    __action: "pageListV2",
  });
  const answer = await createDesktopContract(repo)("selectPhoto/pageListV2", {
    data: {
      pageIndex: page,
      pageSize: 20,
      param: { nameOrShowId: url.searchParams.get("keyword") || "" },
    },
  });
  return {
    ...answer.data,
    items: answer.data.items.map((row: Row) => ({
      ...settings(row),
      originalTotal: row.oriPicTotal,
      selectedTotal: row.selectedTotal,
      retouchedTotal: row.jxPicTotal,
      updatedAt: row.updateTime,
    })),
  };
}
export async function selectionDetail(env: Env, tenant: Tenant, id: string) {
  const { project, repo } = await loadProject(env, tenant, id);
  const photos = repo
    .rows("selectPhotoDetail")
    .filter((row) => String(row.selectPhotoId) === id);
  return {
    ...settings(project),
    password: project.password || "",
    netDiskUrl: project.netDiskUrl || "",
    extractedCode: project.extractedCode || "",
    customerName: project.customerName || "",
    contact: project.contact || "",
    originalTotal: photos.filter((row) => Number(row.type) === 0).length,
    selectedTotal: photos.filter(
      (row) => row.isSelected === true || row.isSelected === 1,
    ).length,
    retouchedTotal: photos.filter((row) => Number(row.type) === 2).length,
    photos: photos.map((row) => ({
      id: String(row.id),
      name: row.name || "照片",
      url: row.picUrl || row.url || "",
      type: Number(row.type),
      selected: row.isSelected === true || row.isSelected === 1,
      note: row.selectNote || "",
      labels: String(row.labelContent || "")
        .split(";")
        .filter(Boolean),
    })),
    home: { id: tenant.id, name: JSON.parse(tenant.home_json).name },
  };
}
export function validateSelectionSettings(input: Row) {
  const next = {...input};
  next.name = text(next.name, "项目名称", 100);
  for (const key of ["optionalTotal", "addPhotoAmount"] as const) {
    const value = Number(next[key] ?? 0);
    requireValue(
      Number.isFinite(value) &&
        value >= 0 &&
        value <= (key === "optionalTotal" ? 10000 : 100000) &&
        (key !== "optionalTotal" || Number.isSafeInteger(value)),
      "可选张数或加片金额无效",
    );
    if (key === "addPhotoAmount")
      requireValue(
        Math.round(value * 100) / 100 === value,
        "加片金额最多保留两位小数",
      );
    next[key] = value;
  }
  for (const key of [
    "passwordAccessSwitch",
    "noteSwitch",
    "labelSwitch",
    "allowDownloadJx",
    "sortType",
    "screenshotSwitch",
    "watermarkSwitch",
  ]) {
    if (next[key] !== undefined) {
      requireValue([0, 1, "0", "1"].includes(next[key]), "开关设置无效");
      next[key] = Number(next[key]);
    }
  }
  if (next.allowDownloadDp !== undefined)
    requireValue([0, 1, 2].includes(next.allowDownloadDp), "底片下载设置无效");
  if (next.sortSetting !== undefined) {
    requireValue(
      [0, 1, 2, "0", "1", "2"].includes(next.sortSetting),
      "排序设置无效",
    );
    next.sortSetting = Number(next.sortSetting);
  }
  for (const key of [
    "contact",
    "customerName",
    "serviceItem",
    "password",
    "remarks",
    "labelContent",
    "netDiskUrl",
    "extractedCode",
  ]) {
    if (next[key] !== undefined)
      requireValue(
        typeof next[key] === "string" &&
          next[key].length <= (key === "remarks" ? 2000 : 500),
        "项目文字过长或无效",
      );
  }
  if (Number(next.passwordAccessSwitch) === 0)
    text(next.password, "访问密码", 18);
  if (next.labelContent) {
    const labels = next.labelContent
      .split(/[;；\n]/)
      .map((label: string) => label.trim())
      .filter(Boolean);
    requireValue(
      labels.length <= 5 &&
        new Set(labels).size === labels.length &&
        labels.every((label: string) => label.length <= 20),
      "最多设置5个不重复的标记，每个20字以内",
    );
    next.labelContent = labels.join(";");
  }
  if (next.netDiskUrl)
    requireValue(
      /^https?:\/\/[^\s]+$/.test(next.netDiskUrl),
      "网盘链接须为HTTP或HTTPS地址",
    );
  if (next.watermarkType !== undefined) requireValue([1,2].includes(Number(next.watermarkType)) || Number(next.watermarkSwitch) !== 1 && Number(next.watermarkType) === 0, "水印类型无效");
  for (const key of ["fontsize", "transparency"]) if(next[key] !== undefined)
    requireValue(Number.isFinite(Number(next[key])) && Number(next[key]) >= 0 && Number(next[key]) <= 100, "水印设置无效");
  if(next.watermarkContent !== undefined) requireValue(typeof next.watermarkContent === "string" && next.watermarkContent.length <= 2048, "水印内容无效");
  if(Number(next.watermarkSwitch) === 1 && Number(next.watermarkType) === 2)
    requireValue(/^https?:\/\/[^\s]+$/.test(next.watermarkContent || ""), "请选择有效的图片水印");
  return next;
}
export async function saveSelection(
  env: Env,
  tenant: Tenant,
  input: Row,
  id?: string,
) {
  requireValue(
    Object.keys(input).every((key) => projectFields.has(key)),
    "选片设置字段无效",
  );
  const loaded = await loadDesktop(env, tenant, "selectPhoto", {
    id,
    __action: "edit",
  });
  const existing = id
    ? loaded.repo.rows("selectPhoto").find((row) => String(row.id) === id)
    : undefined;
  if (id && !existing)
    throw new ApiError(404, "SELECTION_NOT_FOUND", "选片项目不存在");
  const next = validateSelectionSettings({...existing, ...input});
  const project = loaded.repo.upsert("selectPhoto", {
    status: 1,
    passwordAccessSwitch: 1,
    ...next,
    ...(id ? { id: existing!.id } : {}),
  });
  await commitDesktop(env, tenant, loaded.repo, loaded.stored, loaded.home);
  return { id: String(project.id) };
}
export async function changeSelectionStatus(
  env: Env,
  tenant: Tenant,
  id: string,
  input: Row,
) {
  requireValue(
    Object.keys(input).length === 1 && [1, 2, 3, 4, 5].includes(input.status),
    "选片状态无效",
  );
  const loaded = await loadProject(env, tenant, id);
  const photos = loaded.repo
    .rows("selectPhotoDetail")
    .filter((row) => String(row.selectPhotoId) === id);
  if (input.status === 2)
    requireValue(
      photos.some((row) => Number(row.type) === 0),
      "请先在电脑端上传底片",
    );
  if (input.status === 4)
    requireValue(
      photos.some((row) => Number(row.type) === 2) || loaded.project.netDiskUrl,
      "请先上传精修片或设置交付网盘链接",
    );
  loaded.repo.upsert("selectPhoto", {
    ...loaded.project,
    status: input.status,
    ...(input.status === 2 && Number(loaded.project.status) >= 3 ? {selectionRound: randomToken()} : {}),
  });
  const extras =
    Number(loaded.project.status) === input.status
      ? []
      : reminderStatements(
          env,
          tenant.id,
          "selection_status",
          `selection-status:${id}:${input.status}:${tenant.version}`,
          {
            title: "选片项目进度更新",
            subject: loaded.project.name,
            status: ["", "待上传", "待选片", "待精修", "待下载", "已完成"][
              input.status
            ],
            detail: `《${loaded.project.name}》已更新为${["", "待上传", "待选片", "待精修", "待下载", "已完成"][input.status]}`,
            time: reminderTime(),
            page: `/packages/selection/detail?id=${encodeURIComponent(id)}`,
          },
        );
  await commitDesktop(
    env,
    tenant,
    loaded.repo,
    loaded.stored,
    loaded.home,
    extras,
  );
  return { status: input.status };
}
export async function selectionLink(env: Env, tenant: Tenant, id: string) {
  const { project, repo } = await loadProject(env, tenant, id);
  requireValue(
    Number(project.status) >= 2 &&
      repo
        .rows("selectPhotoDetail")
        .some(
          (row) => String(row.selectPhotoId) === id && Number(row.type) === 0,
        ),
    "请先上传底片并开始选片",
  );
  if (Number(project.passwordAccessSwitch) === 0)
    text(project.password, "访问密码", 18);
  const stamp = now(),
    key = randomToken().slice(0, 32);
  await env.DB.prepare(
    `INSERT INTO selection_links(tenant_id,project_id,share_key,created_at,expires_at) VALUES(?,?,?,?,?)
    ON CONFLICT(tenant_id,project_id) DO UPDATE SET share_key=excluded.share_key,created_at=excluded.created_at,expires_at=excluded.expires_at,url_link=''
    WHERE selection_links.expires_at<=?`,
  )
    .bind(tenant.id, id, key, stamp, stamp + 30 * 86400, stamp)
    .run();
  return (await env.DB.prepare(
    "SELECT * FROM selection_links WHERE tenant_id=? AND project_id=?",
  )
    .bind(tenant.id, id)
    .first<SelectionLink>())!;
}
export function createSelectionShareService(transport: typeof fetch = fetch) {
  const code = createSelectionCodeService(transport),
    token = createWechatAccessTokenService(transport);
  return async (env: Env, tenant: Tenant, id: string) => {
    const link = await selectionLink(env, tenant, id);
    let image: Awaited<ReturnType<typeof code>> | undefined;
    let imageError = "";
    try { image = await code(env, {id: link.share_key}); }
    catch (error) { imageError = error instanceof ApiError ? error.message : "小程序码暂不可用，请重试"; }
    let url = link.url_link;
    if (!url) {
      try {
        const credential = await token(env);
        const response = await (env.WECHAT_FETCH || transport)(
          "https://api.weixin.qq.com/wxa/generate_urllink?access_token=" +
            encodeURIComponent(credential),
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            redirect: "manual",
            signal: AbortSignal.timeout(8000),
            body: JSON.stringify({
              path: "packages/selection/customer",
              query: `scene=${link.share_key}`,
              env_version: env.WECHAT_CODE_ENV || "release",
              expire_type: 0,
              expire_time: link.expires_at,
            }),
          },
        );
        const value = (await response.json()) as { url_link?: string };
        if (response.ok && value.url_link?.startsWith("https://")) {
          url = value.url_link;
          await env.DB.prepare(
            "UPDATE selection_links SET url_link=? WHERE tenant_id=? AND project_id=? AND share_key=?",
          )
            .bind(url, tenant.id, id, link.share_key)
            .run();
        }
      } catch {
        /* 小程序码可独立分享；链接不可用时由界面明确提示。 */
      }
    }
    return {
      ...image,
      imageUrl: image ? `data:${image.contentType};base64,${image.imageBase64}` : "",
      imageError,
      path: image?.path || `packages/selection/customer?scene=${link.share_key}`,
      shareUrl: (() => {const target = new URL(env.WEB_APP_URL || "https://live-raven-d3g1uj3v29f48b29d-1319909213.ap-shanghai.app.tcloudbase.com/"); target.hash = "/selection/" + link.share_key; return target.href;})(),
      miniProgramUrl: url,
      shareKey: link.share_key,
      expiresAt: link.expires_at,
    };
  };
}
export const selectionShare = createSelectionShareService();

export async function reopenSelection(env: Env, tenant: Tenant, id: string, preserve: boolean) {
  const loaded = await loadProject(env, tenant, id);
  requireValue(loaded.repo.rows("selectPhotoDetail").some(row => String(row.selectPhotoId) === id && Number(row.type) === 0), "请先上传底片");
  loaded.repo.upsert("selectPhoto", {...loaded.project, status: 2, selectionRound: randomToken(),
    ...(!preserve ? {selectedTotal: 0, addPhotoAmountTotal: 0} : {})});
  const extras = preserve ? [] : [env.DB.prepare(
    "UPDATE selection_photos SET selected=0,note='',labels=?::jsonb WHERE tenant_id=? AND project_id=? AND type=0",
  ).bind(JSON.stringify(""), tenant.id, id)];
  await commitDesktop(env, tenant, loaded.repo, loaded.stored, loaded.home, extras);
  return {status: 2};
}

async function publicProject(env: Env, key: string) {
  const link = await env.DB.prepare(
    "SELECT * FROM selection_links WHERE share_key=? AND expires_at>?",
  )
    .bind(key, now())
    .first<SelectionLink>();
  if (!link)
    throw new ApiError(
      404,
      "SELECTION_LINK_EXPIRED",
      "选片链接不存在或已到期，请联系摄影师",
    );
  const tenant=await loadPortfolio(env.DB,link.tenant_id);
  if (!tenant || tenant.status!=='active')
    throw new ApiError(404, "SELECTION_NOT_FOUND", "选片项目暂不可用");
  return { link, tenant, ...(await loadProject(env, tenant, link.project_id)) };
}
const fingerprint = (project: Row) =>
  sha(`${project.passwordAccessSwitch}:${project.password || ""}`);
async function requireAccess(
  request: Request,
  env: Env,
  link: SelectionLink,
  project: Row,
) {
  if (!settings(project).passwordRequired) return;
  const token = request.headers.get("x-selection-access") || "";
  const row =
    token &&
    (await env.DB.prepare(
      "SELECT credential_hash FROM selection_access WHERE token_hash=? AND share_key=? AND expires_at>?",
    )
      .bind(await sha(token), link.share_key, now())
      .first<{ credential_hash: string }>());
  if (!row || row.credential_hash !== (await fingerprint(project)))
    throw new ApiError(
      403,
      "SELECTION_PASSWORD_REQUIRED",
      "请输入摄影师提供的选片密码",
    );
}
export async function unlockSelection(
  request: Request,
  env: Env,
  key: string,
  input: Row,
) {
  requireValue(
    Object.keys(input).length === 1 && typeof input.password === "string",
    "请输入选片密码",
  );
  const { link, project } = await publicProject(env, key);
  const attempt =
    "selection-password:" +
    (await sha(`${request.headers.get("x-client-ip") || "local"}:${key}`));
  const attempts=(await env.STATE.rateLimit([attempt],300))[0];
  if (attempts > 10)
    throw new ApiError(
      429,
      "SELECTION_PASSWORD_RATE_LIMITED",
      "尝试次数较多，请稍后再试",
    );
  if (
    settings(project).passwordRequired &&
    (!project.password ||
      (await sha(input.password)) !== (await sha(String(project.password))))
  )
    throw new ApiError(403, "SELECTION_PASSWORD_INVALID", "选片密码不正确");
  const accessToken = randomToken(),
    expiresAt = Math.min(link.expires_at, now() + 86400);
  await env.DB.prepare(
    "INSERT INTO selection_access(token_hash,share_key,credential_hash,expires_at) VALUES(?,?,?,?)",
  )
    .bind(await sha(accessToken), key, await fingerprint(project), expiresAt)
    .run();
  return { accessToken, expiresAt };
}
export async function publicSelection(
  request: Request,
  env: Env,
  key: string,
  url: URL,
  draftIds?: string[],
) {
  const { link, tenant, project, repo } = await publicProject(env, key);
  await requireAccess(request, env, link, project);
  const config = settings(project);
  requireValue(config.status >= 2, "摄影师尚未开放此选片项目");
  const page = Number(url.searchParams.get("page") || 1),
    type = Number(url.searchParams.get("type") || 0);
  requireValue(
    Number.isSafeInteger(page) &&
      page >= 1 &&
      page <= 10000 &&
      [0, 1, 2].includes(type),
    "选片分页参数无效",
  );
  let photos = repo
    .rows("selectPhotoDetail")
    .filter((row) => String(row.selectPhotoId) === link.project_id);
  const draft = draftIds && new Set(draftIds);
  photos = photos.filter((row) =>
    type === 1
      ? Number(row.type) === 0 && (draft ? draft.has(String(row.id)) :
        (row.isSelected === true || row.isSelected === 1))
      : Number(row.type) === type,
  );
  if (type === 2 && config.status < 4) photos = [];
  photos.sort((a, b) => compareSelectionPhotos(a, b, project));
  const all = repo
    .rows("selectPhotoDetail")
    .filter(
      (row) =>
        String(row.selectPhotoId) === link.project_id && Number(row.type) === 0,
    );
  return {
    ...config,
    home: { id: tenant.id, name: JSON.parse(tenant.home_json).name },
    expiresAt: link.expires_at,
    originalTotal: all.length,
    selectedTotal: all.filter(row => Number(row.isSelected) === 1).length,
    retouchedTotal: repo.rows("selectPhotoDetail").filter(row => String(row.selectPhotoId) === link.project_id && Number(row.type) === 2).length,
    selectedIds: all
      .filter((row) => row.isSelected === true || row.isSelected === 1)
      .map((row) => String(row.id)),
    items: photos.slice((page - 1) * 60, page * 60).map((row) => ({
      id: String(row.id),
      name: row.name || "照片",
      url: row.picUrl || row.url || "",
      selected: row.isSelected === true || row.isSelected === 1,
      note: row.selectNote || "",
      labels: String(row.labelContent || "")
        .split(";")
        .filter(Boolean),
    })),
    page,
    hasMore: page * 60 < photos.length,
    downloadUrl:
      config.allowDownloadDp === 1
        ? project.netDiskUrl || ""
        : "",
    extractedCode:
      config.allowDownloadDp === 1
        ? project.extractedCode || ""
        : "",
  };
}
export async function submitSelection(
  request: Request,
  env: Env,
  key: string,
  input: Row,
) {
  requireValue(
    Object.keys(input).every((name) =>
      [
        "requestKey",
        "selectedIds",
        "notes",
        "labels",
        "acknowledgeExtra",
        "revision",
      ].includes(name),
    ),
    "选片提交字段无效",
  );
  const { link, tenant, project, repo, stored, home } = await publicProject(
    env,
    key,
  );
  await requireAccess(request, env, link, project);
  const requestKey = text(input.requestKey, "提交编号", 100);
  requireValue(/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey), "提交编号无效");
  requireValue(
    Array.isArray(input.selectedIds) &&
      input.selectedIds.length > 0 &&
      input.selectedIds.length <= 10000 &&
      input.selectedIds.every((id: unknown) => typeof id === "string") &&
      new Set(input.selectedIds).size === input.selectedIds.length,
    "请至少选择一张照片，照片编号不能重复",
  );
  const config = settings(project),
    selectedIds = [...input.selectedIds].sort() as string[];
  const selectedSet = new Set(selectedIds);
  const notes = input.notes || {},
    labels = input.labels || {};
  requireValue(
    typeof notes === "object" &&
      !Array.isArray(notes) &&
      typeof labels === "object" &&
      !Array.isArray(labels),
    "照片备注或标记无效",
  );
  const contentHash = await sha(
    JSON.stringify({
      selectedIds,
      notes: Object.entries(notes).sort(),
      labels: Object.entries(labels)
        .sort()
        .map(([id, values]) => [
          id,
          Array.isArray(values) ? [...values].sort() : values,
        ]),
    }),
  );
  const previous = await env.DB.prepare(
    "SELECT content_hash,selected_total,extra_amount FROM selection_submissions WHERE tenant_id=? AND project_id=? AND request_key=?",
  )
    .bind(tenant.id, link.project_id, requestKey)
    .first<{
      content_hash: string;
      selected_total: number;
      extra_amount: number;
    }>();
  if (previous) {
    if (previous.content_hash !== contentHash)
      throw new ApiError(
        409,
        "SELECTION_SUBMISSION_CONFLICT",
        "相同提交编号已用于其他选片结果",
      );
    return {
      submitted: true,
      selectedTotal: previous.selected_total,
      extraAmount: Number(previous.extra_amount),
    };
  }
  const originals = repo
    .rows("selectPhotoDetail")
    .filter(
      (row) =>
        String(row.selectPhotoId) === link.project_id && Number(row.type) === 0,
    );
  const byId = new Map(originals.map(row => [String(row.id), row]));
  if (input.revision !== undefined && input.revision !== config.revision)
    throw new ApiError(409, "SELECTION_CHANGED", "项目设置已更新，请刷新后核对并重新提交");
  requireValue(
    selectedIds.every((id) => byId.has(id)),
    "包含其他项目或已删除的照片，请刷新后重新选择",
  );
  for (const [id, value] of Object.entries(notes))
    requireValue(
      config.noteEnabled &&
        selectedSet.has(id) &&
        typeof value === "string" &&
        value.length <= 500,
      "照片备注无效或未开启",
    );
  for (const [id, value] of Object.entries(labels))
    requireValue(
      config.labelEnabled &&
        selectedSet.has(id) &&
        Array.isArray(value) &&
        value.length <= 5 &&
        value.every((label) => config.labels.includes(label)) &&
        new Set(value).size === value.length,
      "照片标记无效或未开启",
    );
  const extraTotal =
    config.optionalTotal > 0
      ? Math.max(0, selectedIds.length - config.optionalTotal)
      : 0;
  const extraAmount =
    Math.round(extraTotal * config.addPhotoAmount * 100) / 100;
  requireValue(
    extraAmount === 0 || input.acknowledgeExtra === true,
    "请确认加选张数和加片金额",
  );
  const canonical = selectedIds.map((id) => {
    const previous = byId.get(id)!;
    return {
      id,
      note: config.noteEnabled
        ? String(notes[id] ?? previous.selectNote ?? "")
        : "",
      labels: config.labelEnabled
        ? (
            labels[id] ??
            String(previous.labelContent || "")
              .split(";")
              .filter((label: string) => config.labels.includes(label))
          )
            .slice()
            .sort()
        : [],
    };
  });
  if (config.status !== 2)
    throw new ApiError(
      409,
      "SELECTION_CLOSED",
      "当前项目已结束选片，请联系摄影师重新开放",
    );
  const next = {
    ...project,
    status: 3,
    selectedTotal: selectedIds.length,
    addPhotoAmountTotal: extraAmount,
  };
  repo.upsert("selectPhoto", next);
  // 按编号批量更新选择结果、备注与标记。
  const payload = canonical.map((item) => [
    item.id,
    item.note,
    item.labels.join(";"),
  ]);
  const extras = [
    env.DB.prepare(
      `WITH selected AS (
        SELECT value->>0 id,value->>1 note,value->>2 labels FROM jsonb_array_elements(?::jsonb)
      ), desired AS (
        SELECT p.tenant_id,p.id,CASE WHEN s.id IS NULL THEN 0 ELSE 1 END selected,s.note,s.labels
        FROM selection_photos p LEFT JOIN selected s ON s.id=p.id
        WHERE p.tenant_id=? AND p.project_id=? AND p.type=0
      ) UPDATE selection_photos p SET selected=d.selected,note=COALESCE(d.note,''),labels=to_jsonb(COALESCE(d.labels,''))
        FROM desired d WHERE p.tenant_id=d.tenant_id AND p.id=d.id`,
    ).bind(JSON.stringify(payload), tenant.id, link.project_id),
    env.DB.prepare(
      "INSERT INTO selection_submissions(tenant_id,project_id,request_key,content_hash,selected_total,extra_amount,submitted_at) VALUES(?,?,?,?,?,?,?)",
    ).bind(
      tenant.id,
      link.project_id,
      requestKey,
      contentHash,
      selectedIds.length,
      extraAmount,
      now(),
    ),
    ...reminderStatements(
      env,
      tenant.id,
      "selection",
      `selection-submit:${link.project_id}:${requestKey}`,
      {
        title: "客户已完成选片",
        subject: project.name || "选片项目",
        detail: `《${project.name}》已提交${selectedIds.length}张照片${extraTotal ? `，其中加选${extraTotal}张，待核对加片金额${extraAmount}元` : ""}`,
        status: "已完成",
        time: reminderTime(),
        quantity: selectedIds.length,
        amount: extraAmount,
        page: `/packages/selection/detail?id=${encodeURIComponent(link.project_id)}`,
      },
    ),
  ];
  try {await commitDesktop(env,tenant,repo,stored,home,extras);}
  catch(error) {
    if(!(error instanceof ApiError && error.code==='VERSION_CONFLICT')) throw error;
    const saved=await env.DB.prepare("SELECT content_hash,selected_total,extra_amount FROM selection_submissions WHERE tenant_id=? AND project_id=? AND request_key=?")
      .bind(tenant.id,link.project_id,requestKey).first<{content_hash:string;selected_total:number;extra_amount:string}>();
    if(!saved) throw error;
    if(saved.content_hash!==contentHash) throw new ApiError(409,"SELECTION_SUBMISSION_CONFLICT","相同提交编号已用于其他选片结果");
    return {submitted:true,selectedTotal:saved.selected_total,extraAmount:Number(saved.extra_amount)};
  }
  return { submitted: true, selectedTotal: selectedIds.length, extraAmount };
}

export async function selectionDraftPhotos(request: Request, env: Env, key: string, input: Row) {
  requireValue(Object.keys(input).every(k => ["ids", "page"].includes(k)) && Array.isArray(input.ids) && input.ids.length <= 10000 && input.ids.every((id: unknown) => typeof id === "string"), "选片照片编号无效");
  const url = new URL(request.url); url.searchParams.set("type", "1"); url.searchParams.set("page", String(input.page || 1));
  return publicSelection(request, env, key, url, [...new Set(input.ids)] as string[]);
}
export async function downloadSelectionPhoto(request: Request, env: Env, key: string, input: Row) {
  requireValue(Object.keys(input).length === 1 && typeof input.id === "string", "照片编号无效");
  const {link, project, repo, tenant} = await publicProject(env, key);
  await requireAccess(request, env, link, project);
  const config = settings(project), photo = repo.rows("selectPhotoDetail").find(row => String(row.selectPhotoId) === link.project_id && String(row.id) === input.id);
  requireValue(config.status >= 2 && photo, "照片不存在或项目尚未开放");
  const allowed = Number(photo!.type) === 2 ? config.status >= 4 && config.allowDownloadJx === 1
    : Number(photo!.type) === 0 && (config.allowDownloadDp === 1 || config.allowDownloadDp === 2 && Number(photo!.isSelected) === 1);
  if(!allowed) throw new ApiError(403, "SELECTION_DOWNLOAD_DISABLED", "摄影师暂未允许下载这张照片");
  return {url: photo!.picUrl || photo!.url, name: photo!.name, home: {id: tenant.id}};
}
