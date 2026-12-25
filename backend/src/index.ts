import {adminOverview} from "./admin-overview";
import {adminResources} from "./admin-resources";
import {platformSettings, webClientUrl} from "./platform-settings";
import {authenticateSession,redeemAccessTicket,revokeSession,cleanupSessions} from "./auth-store";
import {adminAccounts,updateAdminAccount} from "./admin-accounts";
import {loadPortfolio,writePortfolio,pageWorks,loadWork} from "./portfolio-store";
import {desktopDownloads} from "./desktop-downloads";
import {selectionList, selectionDetail, saveSelection, changeSelectionStatus, selectionShare, publicSelection, unlockSelection, submitSelection, selectionDraftPhotos, downloadSelectionPhoto} from "./selection";
import {SELECTION_SUBMIT_BODY_LIMIT, SELECTION_DRAFT_BODY_LIMIT} from "./selection-limits";
import {reminderSettings, updateReminderSettings, authorizeReminder, reminderHistory} from "./wechat-reminders";
import {createDesktopLogin, scanDesktopLogin, decideDesktopLogin, pollDesktopLogin, cancelDesktopLogin, denyDesktopLogin} from "./desktop-wechat";
import {APP_NAME_EN} from "../../src/config/brand";
import { randomToken, sha } from "./crypto";
import {observe, safeError} from "./observation";
import {desktopRequest} from "./desktop";
import { passwordLogin } from "./password-auth";
import {accountSecurity, changeAccountPassword, requestAccountClosure, cleanupClosedAccounts} from "./account-security";
import { wechatLogin } from "./wechat-auth";
import {homeCode} from "./home-code";
import {hasActiveMembership, membershipHome} from "./membership";
import {claimReferralRewards, referralInfo} from "./referrals";
import {reserveFeedbackImage, completeFeedbackImage} from "./feedback-images";
import {submitFeedback} from "./feedback";
import {storageInfo, requestStorage, cancelStorage} from "./storage";
import {createPaymentOrder, checkPaymentOrder, paymentOrders, paymentQuote, membershipPaymentCode} from "./virtual-payments";
import {refreshPaymentEntitlements} from "./payment-entitlements";
import {requestMediaRelease,cleanupAbandonedUploads,cleanupReleasedMedia, deleteWorkAndReleaseMedia, mediaReleaseEnabled} from "./media-lifecycle";
import {ownerHome, ownerWork, visitorWork, setWorkPassword, unlockWork, rememberedWorkAccess} from "./work-password";
import { recordVisit, visitorReport } from "./visitors";
import {visitorSettings, updateVisitorSettings, requireVisitorAccess, visitorBlocks, blockVisitor, unblockVisitor} from "./visitor-settings";
import {notificationSummary, notificationList, readNotifications} from "./notifications";
import {changeFollow, followList, followState, followSummary} from "./follows";
import { templateCatalog } from "./templates";
import { guideAssets } from "./guide";
import {collaborationInfo, workspaceTenant, collaborationWorkspaces, switchWorkspace, createCollaborationInvitation, collaborationInvitation, acceptCollaborationInvitation, updateCollaborationMember, revokeCollaborationInvitation} from "./collaboration";
import { exampleCategories, examplePage } from "./examples";
import { officialAccountGuide, officialAccountPaths } from "./official-account";
import {requireWatermarkMember, validateWatermark, watermarkInfo, watermarkPreview, watermarkedHome} from "./watermark";
import {photoCalendar} from "./photo-calendar";
import {homeIntroduction} from "./onboarding";
import {systemAssets} from "./system-assets";
import { normalizeContactPhones } from "../../src/domain/profile";
import { navigationMenus } from "../../src/domain/navigation";
import { navigationGuide } from "./navigation";
import { workDisplay } from "../../src/domain/work-display";
import { workDisplayOptions } from "./work-display";
import {legalDocuments} from "../../src/domain/legal-documents";
import {requireTemplateAccess} from "./template-access";
import { workRecommendations } from "../../src/domain/work-recommendations";
import { workCategory } from "../../src/domain/work-categories";
import { servicePackages } from "../../src/domain/services";
import { changeLike, likeStates, likesList, prepareLikesShare, publishedHome, sharedLikes } from "./likes";
import {bookingOptions, createBooking, bookingList, getBooking, updateBooking} from "./bookings";
import {publicSchedules, scheduleRequest} from "./schedule";
import type { ServicePackage } from "../../src/types/home";
import {
  confirmAndPublish,
  mediaConfigured,
  removeObject,
  requireMedia,
  uploadForm,
} from "./cos";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type HomePage,
  type Tenant,
  type Upload,
} from "./types";
const MiB = 1024 * 1024;
const workImageMaxBytes = 32 * MiB;
// Already published uploads remain valid when editing existing works.
const storedWorkImageMaxBytes = 100 * MiB;
function workImageLimit(tenant: Tenant) {
  const home = JSON.parse(tenant.home_json) as HomePage;
  return home.memberStatus === 0 || home.memberStatus === 5 ? 20 : tenant.plan === "basic" ? 150 : 300;
}
const videoLimits = {
  basic: 0,
  advanced: 200 * MiB,
  professional: 500 * MiB,
  team: 800 * MiB,
};
const introductionVideoLimits = {...videoLimits, basic: 30 * MiB};
function homeVideoLimit(tenant: Tenant) {
  const {memberStatus} = JSON.parse(tenant.home_json) as HomePage;
  return memberStatus === 0 || memberStatus === 5 ? 0 : introductionVideoLimits[tenant.plan];
}
const mimeExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
};
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
async function body(request: Request, allowArray = false, maximumBytes = 32768): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new ApiError(415, "JSON_REQUIRED", "请使用JSON请求");
  const reader = request.body?.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  if (reader)
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maximumBytes) {
        await reader.cancel();
        throw new ApiError(413, "BODY_TOO_LARGE", "请求内容过大");
      }
      chunks.push(value);
    }
  try {
    const buffer = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.length;
    }
    const data = JSON.parse(new TextDecoder().decode(buffer));
    requireValue(
      data && typeof data === "object" && (allowArray || !Array.isArray(data)),
      "请求格式不正确",
    );
    return Array.isArray(data) ? {items: data} : data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "INVALID_JSON", "JSON格式不正确");
  }
}
async function tenantFor(request: Request, env: Env) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) throw new ApiError(401, "UNAUTHORIZED", "请先登录");
  const path=new URL(request.url).pathname;
  const needsWorks=path==='/v1/me' || path.startsWith('/v1/desktop/')
    || /^\/v1\/me\/(home|categories|covers|introduction|works|work-settings|work-display|services|service-settings|navigation|watermark)(?:\/|$)/.test(path);
  const tenant=await env.DB.transaction(async tx=>{
    const identity=await authenticateSession(tx,await sha(token));
    return identity ? workspaceTenant(tx,identity,path,needsWorks?false:"none") : null;
  },{readOnly:true,repeatableRead:true});
  if (!tenant)
    throw new ApiError(401, "UNAUTHORIZED", "登录已过期，请重新登录");
  const actorRole = tenant.role;
  const quotaLimit = await refreshPaymentEntitlements(env.DB, tenant.id);
  if (quotaLimit !== undefined) {
    Object.assign(tenant, await loadPortfolio(env.DB, tenant.id, needsWorks ? false : "none"));
    tenant.quota_bytes = quotaLimit;
  }
  tenant.role = actorRole;
  tenant.home_json = JSON.stringify(membershipHome(tenant));
  return tenant;
}
function account(tenant: Tenant, env: Env) {
  const fullHome = watermarkedHome(ownerHome(JSON.parse(tenant.home_json) as HomePage));
  const home = tenant.collaboration_role === "limited" ? {covers: [], coverVideo: "", videoUrl: "", synopsis: "", phone: "", wechat: "", qrCode: "", address: "", latitude: null, longitude: null, ...Object.fromEntries([
    "id", "name", "logo", "memberStatus", "membershipExpiresAt", "categories", "works", "services", "serviceCategories",
    "workDefaults", "workDisplay", "watermark", "watermarkSuffix", "serviceSort", "showWorkNames", "workTitle", "serviceTitle", "templateId",
  ].map(key => [key, fullHome[key as keyof HomePage]]))} : fullHome;
  return {
    home,
    workspace: {ownerId: tenant.id, actorId: tenant.actor_id || tenant.id, permission: tenant.collaboration_role || "owner"},
    version: tenant.version,
    plan: tenant.plan,
    role: tenant.role || "user",
    published: Boolean(tenant.published),
    quota: {
      totalBytes: tenant.quota_bytes,
      usedBytes: tenant.used_bytes,
      reservedBytes: tenant.reserved_bytes,
    },
    capabilities: {
      mediaConfigured: mediaConfigured(env),
      localMock: env.APP_ENV === "local",
      imageMaxBytes: 20 * MiB,
      workImageMaxBytes,
      workImageMaxCount: workImageLimit(tenant),
      videoMaxBytes: videoLimits[tenant.plan],
      introductionVideoMaxBytes: introductionVideoLimits[tenant.plan],
      homeVideoMaxBytes: homeVideoLimit(tenant),
    },
  };
}
async function saveHome(
  env: Env,
  tenant: Tenant,
  home: HomePage,
  published = tenant.published,
) {
  await env.DB.transaction(tx=>writePortfolio(tx,tenant,home,published));
  return {home:ownerHome(home),version:tenant.version+1};
}
async function redeem(request: Request, env: Env) {
  const input=await body(request),code=text(input.code,"登录口令",100);
  return json(await redeemAccessTicket(env.DB,env.STATE,code));
}

async function reserveUpload(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request);
  if (typeof input.requestKey === "string" && input.requestKey.startsWith("feedback-"))
    return json(await reserveFeedbackImage(env, tenant, input), 201);
  requireMedia(env);
  const name = text(input.name, "文件名", 160),
    mime = text(input.mime, "文件类型", 80),
    requestKey = text(input.requestKey, "请求标识", 100);
  requireValue(mimeExtensions[mime], "仅支持JPEG、PNG、WebP图片和MP4视频");
  requireValue(input.purpose === undefined || (["home-cover", "work-image"].includes(String(input.purpose)) && mime.startsWith("image/")) ||
    (["introduction-video", "home-video"].includes(String(input.purpose)) && mime.startsWith("video/")), "上传用途无效");
  const size = input.size;
  requireValue(
    typeof size === "number" && Number.isSafeInteger(size) && size > 0,
    "文件大小不正确",
  );
  const max = mime.startsWith("video/") ? (input.purpose === "home-video" ? homeVideoLimit(tenant) : input.purpose === "introduction-video" ? introductionVideoLimits[tenant.plan] : videoLimits[tenant.plan]) : input.purpose === "work-image" ? workImageMaxBytes : input.purpose === "home-cover" ? 30_720_000 : 20 * MiB;
  if (max === 0)
    throw new ApiError(403, "VIDEO_NOT_IN_PLAN", input.purpose === "home-video" ? "上传视频为会员专属服务，请开通后使用" : "当前套餐仅支持外链视频");
  if (size > max)
    throw new ApiError(413, "FILE_TOO_LARGE", input.purpose === "work-image"
      ? "单张作品图片不能超过32MB，请压缩后上传" : `单个文件不能超过${max / MiB}MB`);
  let upload = await env.DB.prepare(
    "SELECT * FROM uploads WHERE tenant_id=? AND request_key=?",
  )
    .bind(tenant.id, requestKey)
    .first<Upload>();
  if (!upload) {
    const id = crypto.randomUUID(),
      ext = mimeExtensions[mime];
    if (env.OBS) env.OBS.uploadId = id;
    try {
      await env.DB.prepare(
        "INSERT INTO uploads(id,tenant_id,request_key,original_name,mime,expected_size,staging_key,object_key,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
      )
        .bind(
          id,
          tenant.id,
          requestKey,
          name,
          mime,
          size,
          `yingji/staging/${tenant.id}/${id}.${ext}`,
          `yingji/published/${tenant.id}/${id}.${ext}`,
          now() + 600,
          now(),
        )
        .run();
    } catch (error) {
      upload = await env.DB.prepare(
        "SELECT * FROM uploads WHERE tenant_id=? AND request_key=?",
      )
        .bind(tenant.id, requestKey)
        .first<Upload>();
      if (!upload) {
        if (
          String(error).includes("QUOTA_EXCEEDED") ||
          String(error).includes("CHECK constraint")
        )
          {
            observe(env, "warn", "quota.rejected", {tenantId: tenant.id, expectedBytes: size});
            throw new ApiError(409, "QUOTA_EXCEEDED", "存储空间不足");
          }
        throw error;
      }
    }
    upload ||= await env.DB.prepare("SELECT * FROM uploads WHERE id=?")
      .bind(id)
      .first<Upload>();
  }
  if (!upload) throw new ApiError(500, "UPLOAD_FAILED", "无法创建上传任务");
  if (upload.released_at != null) throw new ApiError(410, "MEDIA_RELEASED", "文件已删除，请重新选择文件");
  if (env.OBS) env.OBS.uploadId = upload.id;
  if (
    upload.expected_size !== size ||
    upload.mime !== mime ||
    upload.original_name !== name
  )
    throw new ApiError(
      409,
      "IDEMPOTENCY_CONFLICT",
      "同一请求标识不能用于不同文件",
    );
  if (upload.status === "complete")
    return json({ id: upload.id, status: upload.status, url: upload.url });
  if (upload.status !== "reserved" || upload.expires_at <= now())
    throw new ApiError(410, "UPLOAD_EXPIRED", "上传授权已过期，请重新选择文件");
  observe(env, "info", "upload.authorized", {tenantId: tenant.id, expectedBytes: upload.expected_size, status: upload.status});
  return json(
    {
      id: upload.id,
      status: "reserved",
      expiresAt: upload.expires_at,
      upload: await uploadForm(env, upload),
    },
    201,
  );
}
async function completeUpload(env: Env, tenant: Tenant, id: string) {
  if (env.OBS) env.OBS.uploadId = id;
  observe(env, "info", "upload.confirm.started", {tenantId: tenant.id});
  const upload = await env.DB.prepare(
    "SELECT * FROM uploads WHERE id=? AND tenant_id=?",
  )
    .bind(id, tenant.id)
    .first<Upload>();
  if (!upload) {
    const foreign=await env.DB.prepare("SELECT 1 FROM uploads WHERE id=?").bind(id).first();
    if(foreign) throw new ApiError(404,"UPLOAD_NOT_FOUND","文件不存在");
    return json(await completeFeedbackImage(env,tenant,id));
  }
  if (upload.released_at != null) throw new ApiError(410, "MEDIA_RELEASED", "文件已删除，请重新选择文件");
  if (upload.status === "complete") {
    observe(env, "info", "upload.confirm.replayed", {tenantId: tenant.id});
    return json({ id, status: "complete", url: upload.url, mime: upload.mime });
  }
  if (upload.status !== "reserved" || upload.expires_at + 120 <= now())
    throw new ApiError(410, "UPLOAD_EXPIRED", "上传任务已过期");
  const lease = randomToken();
  const locked = await env.DB.prepare(
    "UPDATE uploads SET lease_token=?,lease_until=? WHERE id=? AND tenant_id=? AND status='reserved' AND (lease_until IS NULL OR lease_until<?) RETURNING id",
  )
    .bind(lease, now() + 60, id, tenant.id, now())
    .first();
  if (!locked)
    throw new ApiError(409, "UPLOAD_CONFIRMING", "文件正在确认，请稍后重试");
  let url: string;
  try {
    url = await confirmAndPublish(env, upload);
  } catch (error) {
    await env.DB.prepare(
      "UPDATE uploads SET lease_token=NULL,lease_until=NULL WHERE id=? AND lease_token=?",
    )
      .bind(id, lease)
      .run();
    throw error;
  }

  const updated = await env.DB.prepare(
    "UPDATE uploads SET status='complete',url=?,lease_token=NULL,lease_until=NULL WHERE id=? AND tenant_id=? AND status='reserved' AND lease_token=? RETURNING id",
  )
    .bind(url, id, tenant.id, lease)
    .first();
  if (!updated) {
    const row = await env.DB.prepare("SELECT status,released_at FROM uploads WHERE id=?")
      .bind(id)
      .first<{ status: string; released_at: number | null }>();
    if (row?.released_at != null) {
      // 租约超时的旧复制若迟到，重新排队，避免已回收对象被重新写回后遗漏清理。
      await env.DB.prepare("UPDATE media_deletions SET generation=generation+1,deleted_at=NULL,queued_at=? WHERE upload_id=? AND tenant_id=?")
        .bind(now(), id, tenant.id).run();
      throw new ApiError(410, "MEDIA_RELEASED", "文件已删除，请重新选择文件");
    }
    if (row?.status !== "complete")
      throw new ApiError(409, "UPLOAD_EXPIRED", "上传任务已被回收");
  }
  observe(env, "info", "upload.confirm.completed", {tenantId: tenant.id, bytes: upload.expected_size});
  if (updated) observe(env, "info", "quota.committed", {tenantId: tenant.id, bytes: upload.expected_size});
  return json({ id, status: "complete", url, mime: upload.mime });
}
async function mediaByIds(env: Env, tenant: Tenant, ids: unknown, maximum = 20) {
  requireValue(
    Array.isArray(ids) &&
      ids.length > 0 &&
      ids.length <= maximum &&
      ids.every((id) => typeof id === "string" && id.length < 100),
    `请选择1至${maximum}个已上传文件`,
  );
  const files: Upload[] = [];
  for (let start = 0; start < ids.length; start += 80) {
    const chunk = ids.slice(start, start + 80);
    const values = await env.DB.prepare(`SELECT * FROM uploads WHERE tenant_id=? AND status='complete' AND released_at IS NULL AND id IN (${chunk.map(() => "?").join(",")})`).bind(tenant.id, ...chunk).all<Upload>();
    files.push(...values.results);
  }
  const ordered = ids.map(id => files.find(item => item.id === id));
  requireValue(ordered.every(Boolean), "文件不存在、尚未完成或不属于当前账号");
  return ordered as Upload[];
}
function applyWorkSettings(home: HomePage, work: HomePage["works"][number], input: Record<string, unknown>) {
  setWorkPassword(home, work, input.accessPassword);
  work.detail ||= {layout:0,showHeader:true,imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,viewCount:0,shareHomeVisible:true,...home.workDefaults,media:existingMedia(work)};
  for (const key of ["published", "pinned", "imageSavingAllowed", "showCreatedAt"]) if (input[key] !== undefined)
    requireValue(typeof input[key] === "boolean", "作品设置无效");
  if (input.published !== undefined) work.published = input.published as boolean;
  if (input.pinned !== undefined) work.pinned = input.pinned as boolean;
  if (input.layout !== undefined) requireValue([0, 1, 2].includes(input.layout as number), "图片布局无效");
  if (input.categoryId !== undefined || input.categoryIds !== undefined) {
    requireValue(input.categoryId === undefined || input.categoryIds === undefined, "分类参数重复");
    const single = input.categoryId === undefined ? "" : text(input.categoryId, "分类", 100, false);
    const ids = input.categoryIds ?? (single ? [single] : []);
    requireValue(Array.isArray(ids) && ids.length <= 3 && ids.every(id => typeof id === "string" && workCategory(home.categories,id)) && new Set(ids).size === ids.length, "最多选择3个有效分类");
    work.categoryId = ids[0] || "";
    work.categoryIds = ids;
    work.categoryNames = ids.map(id => workCategory(home.categories,id)!.name);
  }
  if (input.layout !== undefined || input.imageSavingAllowed !== undefined || input.showCreatedAt !== undefined) {
    work.detail = {...work.detail || {layout: 0, showHeader: true, imageSavingAllowed: true, showCreatedAt: true,
      showViewCount: true, viewCount: 0, shareHomeVisible: true,
      media: work.videoUrl ? [{id: work.id, type: 1, url: work.videoUrl}] : work.images.map((url, index) => ({id: `${work.id}-${index}`, type: 0, url, isCover: index === 0}))},
      ...(input.layout !== undefined ? {layout: input.layout as 0 | 1 | 2} : {}),
      ...(input.imageSavingAllowed !== undefined ? {imageSavingAllowed: input.imageSavingAllowed as boolean} : {}),
      ...(input.showCreatedAt !== undefined ? {showCreatedAt: input.showCreatedAt as boolean} : {})};
  }
}
function existingMedia(work: HomePage["works"][number]): NonNullable<HomePage["works"][number]["detail"]>["media"] {
  return work.detail?.media?.length ? work.detail.media : work.videoUrl ? [{id: work.id, type: 1 as const, url: work.videoUrl}] : work.images.map((url,index)=>({id: `${work.id}-${index}`,type: 0 as const,url}));
}
function sameMediaUrl(left: string, right: string) {
  if (left === right) return true;
  try {const a = new URL(left), b = new URL(right); return a.origin === b.origin && a.pathname === b.pathname;} catch {return false;}
}
async function changeWorkHeaderImage(env: Env, tenant: Tenant, work: HomePage["works"][number], mediaId: unknown) {
  if (mediaId === undefined) return;
  if (mediaId === null) {
    delete work.headerImage;
    return;
  }
  const [file] = await mediaByIds(env, tenant, [mediaId]);
  requireValue(file.mime.startsWith("image/"), "作品置顶图必须是图片");
  requireValue(file.expected_size <= storedWorkImageMaxBytes, "作品图片不能超过100MB");
  work.headerImage = file.url!;
}
async function changeWorkMedia(env: Env, tenant: Tenant, work: HomePage["works"][number], input: Record<string, unknown>) {
  const previous = existingMedia(work);
  const references = input.media ?? previous.map(item => item.type===2 ? {feedId:item.feedId,poster:{url:item.poster || item.url}} : {url: item.url});
  requireValue(Array.isArray(references) && references.length > 0 && references.length <= workImageLimit(tenant) + 5, "作品文件数量无效或为空");
  const newIds = [...new Set([...references.flatMap(reference=>[reference,reference?.poster]), input.cover, input.cutCover].flatMap(reference => reference && typeof reference === "object" && typeof (reference as {mediaId?: unknown}).mediaId === "string" ? [(reference as {mediaId: string}).mediaId] : []))];
  const files = newIds.length ? await mediaByIds(env, tenant, newIds, workImageLimit(tenant) + 7) : [];
  const resolve = async (reference: unknown, cover = false): Promise<NonNullable<HomePage["works"][number]["detail"]>["media"][number]> => {
    if (!cover && reference && typeof reference === "object" && "feedId" in reference) {
      const ref=reference as {feedId?:unknown;poster?:unknown};
      requireValue(Object.keys(ref).every(key=>["feedId","poster"].includes(key)),"视频号引用无效");
      const feedId=text(ref.feedId,"视频ID",507);requireValue(/^export\/\S{1,500}$/.test(feedId),"视频ID有误");
      const poster=await resolve(ref.poster,true);requireValue(poster.type===0,"视频封面必须是图片");
      if (!hasActiveMembership(tenant) && !previous.some(item=>item.type===2&&item.feedId===feedId&&sameMediaUrl(item.poster || item.url,poster.url))) throw new ApiError(403,"CHANNEL_VIDEO_PLAN_REQUIRED","上传视频号视频为会员专属服务，请开通后使用");
      return {id:previous.find(item=>item.type===2&&item.feedId===feedId)?.id || crypto.randomUUID(),type:2 as const,url:poster.url,poster:poster.url,feedId};
    }
    requireValue(reference && typeof reference === "object" && !Array.isArray(reference) && Object.keys(reference).length === 1, "媒体引用无效");
    const ref = reference as {mediaId?: unknown; url?: unknown};
    if (typeof ref.mediaId === "string") {
      const file = files.find(item=>item.id===ref.mediaId)!;
      if (file.mime.startsWith("image/")) requireValue(file.expected_size <= storedWorkImageMaxBytes, "作品图片不能超过100MB");
      else requireValue(!cover && file.expected_size <= videoLimits[tenant.plan] && videoLimits[tenant.plan] > 0, "视频超过当前套餐限制");
      return {id:file.id,type:file.mime.startsWith("image/") ? 0 as const : 1 as const,url:file.url!};
    }
    requireValue(typeof ref.url === "string", "媒体引用无效");
    if (cover) {
      const poster=previous.find(item=>item.type===2&&sameMediaUrl(item.poster || item.url,ref.url as string));
      if (poster) return {id:poster.id+"-poster",type:0 as const,url:poster.poster || poster.url};
    }
    const found = previous.find(item => item.type!==2&&sameMediaUrl(item.url, ref.url as string));
    if (found) return {...found};
    requireValue(cover && Boolean(work.cover) && sameMediaUrl(work.cover, ref.url as string), "文件不属于当前作品");
    return {id:work.id + "-cover",type:0 as const,url:work.cover};
  };
  const media = [];
  for (const reference of references) media.push(await resolve(reference));
  requireValue(new Set(media.map(item=>item.type===2?"channel:"+item.feedId:item.url)).size === media.length, "媒体文件不能重复");
  const images = media.filter(item=>item.type===0), videos = media.filter(item=>item.type!==0);
  requireValue(images.length <= workImageLimit(tenant), `作品最多${workImageLimit(tenant)}张图片`);
  requireValue(videos.length <= (tenant.plan === "team" ? 5 : 1), "视频数量超过套餐上限");
  const cover = input.cover === undefined ? images.find(item=>sameMediaUrl(item.url,work.cover)) || (work.cover && !previous.some(item=>sameMediaUrl(item.url,work.cover)) ? {type:0,url:work.cover} : images[0]) || (videos.find(item=>item.type===2) ? {type:0,url:videos.find(item=>item.type===2)!.url} : undefined) : await resolve(input.cover,true);
  requireValue(!cover || cover.type===0, "封面必须是图片");
  requireValue(!images.length || !cover || !previous.some(item=>item.type===0&&item.url===cover.url) || images.some(item=>item.url===cover.url), "请先更换封面再删除原封面图片");
  const coverChanged = !sameMediaUrl(cover?.url || "", work.cover);
  let cutCover = coverChanged ? "" : work.cutCover || "";
  if (input.cutCover === null) cutCover = "";
  else if (input.cutCover !== undefined) {
    requireValue(Boolean(cover), "裁切封面需要原封面图片");
    const reference = input.cutCover as {url?: unknown};
    const cropped = reference && Object.keys(reference).length === 1 && typeof reference.url === "string" && work.cutCover && sameMediaUrl(reference.url, work.cutCover)
      ? {type:0,url:work.cutCover} : await resolve(input.cutCover,true);
    requireValue(cropped.type === 0, "裁切封面必须是图片");
    cutCover = cropped.url;
  }
  if (coverChanged) delete work.coverAspectRatio;
  if (input.coverAspectRatio !== undefined) {
    requireValue(input.coverAspectRatio === null || typeof input.coverAspectRatio === "number" && Number.isFinite(input.coverAspectRatio) && input.coverAspectRatio > 0 && input.coverAspectRatio <= 1000, "封面比例无效");
    if (input.coverAspectRatio === null) delete work.coverAspectRatio;
    else work.coverAspectRatio = input.coverAspectRatio as number;
  }
  work.cover = cover?.url || ""; work.cutCover = cutCover;
  work.images = images.map(item=>item.url); work.videoUrl = videos.find(item=>item.type===1)?.url; work.picTotal = images.length; work.onlyHaveVideo = videos.length > 0 && !images.length;
  work.detail = {...work.detail || {layout:0,showHeader:true,imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,viewCount:0,shareHomeVisible:true}, media:media.map(item=>({...item,isCover:item.url===work.cover}))};
}
async function changeWorkGeneral(request: Request, env: Env, tenant: Tenant) {
  const home = JSON.parse(tenant.home_json) as HomePage, input = await body(request);
  requireValue(Object.keys(input).length > 0 && Object.keys(input).every(key=>["imageSavingAllowed","showCreatedAt","showViewCount","shareHomeVisible"].includes(key) && typeof input[key]==="boolean"), "通用设置无效");
  home.workDefaults={imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,shareHomeVisible:true,...home.workDefaults,...input};
  for (const work of home.works) {applyWorkSettings(home,work,{});Object.assign(work.detail!,input);}
  return json(await saveHome(env,tenant,home));
}
async function changeWorkOrder(request: Request, env: Env, tenant: Tenant) {
  const home = JSON.parse(tenant.home_json) as HomePage, input = await body(request), ids = input.ids;
  requireValue(Object.keys(input).every(key=>["ids","categoryId","draggedId"].includes(key)), "排序参数无效");
  const categoryId = text(input.categoryId ?? "", "分类", 100, false);
  requireValue(!categoryId || workCategory(home.categories,categoryId), "分类不存在");
  const items = home.works.filter(item=>!categoryId || (item.categoryIds || [item.categoryId]).includes(categoryId));
  requireValue(Array.isArray(ids) && ids.length===items.length && new Set(ids).size===ids.length && ids.every(id=>typeof id==="string"&&items.some(item=>item.id===id)), "作品顺序无效，请刷新后重试");
  const ordered = ids.map(id=>items.find(item=>item.id===id)!);
  if (input.draggedId !== undefined) {
    const index = ids.indexOf(input.draggedId); requireValue(index >= 0, "拖动作品不存在"); const work=ordered[index];
    if (work.pinned && index > 0 && !ordered[index-1].pinned) work.pinned=false;
    else if (!work.pinned && ordered[index+1]?.pinned) work.pinned=true;
  }
  if (categoryId) ordered.forEach((item,index)=>{item.categoryOrder={...item.categoryOrder,[categoryId]:index};});
  else home.works=ordered;
  return json(await saveHome(env, tenant, home));
}
async function changeWork(request: Request, env: Env, tenant: Tenant, id: string) {
  const home = JSON.parse(tenant.home_json) as HomePage, work = home.works.find(item => item.id === id);
  if (!work) throw new ApiError(404, "WORK_NOT_FOUND", "作品不存在");
  if (request.method === "DELETE") {
    home.works = home.works.filter(item => item.id !== id);
    if (mediaReleaseEnabled(env, tenant.id)) return json(await deleteWorkAndReleaseMedia(env, tenant, home, work));
  }
  else {
    const input = await body(request, false, 262144);
    requireValue(Object.keys(input).every(key => ["name", "description", "categoryId", "categoryIds", "published", "pinned", "layout", "imageSavingAllowed", "showCreatedAt", "accessPassword", "media", "cover", "cutCover", "coverAspectRatio", "headerImageMediaId"].includes(key)), "作品字段无效");
    if (input.name !== undefined) work.name = text(input.name, "作品名称", 100);
    if (input.description !== undefined) work.description = text(input.description, "作品说明", 2000, false);
    if (input.media !== undefined || input.cover !== undefined || input.cutCover !== undefined || input.coverAspectRatio !== undefined) await changeWorkMedia(env, tenant, work, input);
    await changeWorkHeaderImage(env, tenant, work, input.headerImageMediaId);
    applyWorkSettings(home, work, input);
    work.updatedAt = new Date().toISOString();
  }
  return json(await saveHome(env, tenant, home));
}
async function createWork(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request),
    name = text(input.name, "作品名称", 100),
    description = text(input.description ?? "", "作品说明", 2000, false);
  requireValue(Object.keys(input).every(key => ["name", "description", "mediaIds", "channelVideos", "coverMediaId", "cutCoverMediaId", "coverAspectRatio", "headerImageMediaId", "categoryId", "categoryIds", "published", "pinned", "layout", "imageSavingAllowed", "showCreatedAt", "requestKey", "accessPassword"].includes(key)), "作品字段无效");
  const requestKey = input.requestKey === undefined ? "" : text(input.requestKey, "请求标识", 100);
  const existingHome = JSON.parse(tenant.home_json) as HomePage;
  const existing = requestKey && existingHome.works.find(item => item.requestKey === requestKey);
  if (existing) return json({home: ownerHome(existingHome), version: tenant.version, work: ownerWork(existing)});
  requireValue(Array.isArray(input.mediaIds) && new Set(input.mediaIds).size === input.mediaIds.length, "媒体文件不能重复");
  requireValue(input.channelVideos===undefined || Array.isArray(input.channelVideos)&&input.channelVideos.length<=5,"视频号引用无效");
  requireValue(input.mediaIds.length>0 || Array.isArray(input.channelVideos)&&input.channelVideos.length>0,"请选择图片或视频");
  const files = input.mediaIds.length ? await mediaByIds(env, tenant, input.mediaIds, workImageLimit(tenant) + 5) : [],
    home = JSON.parse(tenant.home_json) as HomePage,
    videos = files.filter((file) => file.mime.startsWith("video/")), images = files.filter(file => file.mime.startsWith("image/"));
  requireValue(images.length <= workImageLimit(tenant), `作品最多${workImageLimit(tenant)}张图片`);
  if (files.some(file => file.mime.startsWith("image/") && file.expected_size > storedWorkImageMaxBytes))
    throw new ApiError(413, "FILE_TOO_LARGE", "作品图片不能超过100MB");
  requireValue(
    videos.length <= (tenant.plan === "team" ? 5 : 1),
    tenant.plan === "team" ? "视频作品最多支持5个视频" : "视频作品暂时只支持单个视频",
  );
  if (videos.length && !videoLimits[tenant.plan]) throw new ApiError(403, "VIDEO_NOT_IN_PLAN", "当前套餐仅支持外链视频作品");
  if (videos.some(file => file.expected_size > videoLimits[tenant.plan])) throw new ApiError(413, "FILE_TOO_LARGE", "视频大小超过当前套餐限制");
  let coverFile: Upload | undefined;
  if (input.coverMediaId !== undefined) {
    [coverFile] = await mediaByIds(env, tenant, [input.coverMediaId]);
    requireValue(coverFile.mime.startsWith("image/"), "作品封面必须是已上传图片");
    if (coverFile.expected_size > storedWorkImageMaxBytes)
      throw new ApiError(413, "FILE_TOO_LARGE", "作品图片不能超过100MB");
  }
  requireValue(home.works.length < 100, "联调版最多100个作品");
  const categoryId = text(input.categoryId ?? "", "分类", 100, false);
  requireValue(
    !categoryId || workCategory(home.categories,categoryId),
    "分类不存在",
  );
  const work: HomePage["works"][number] = {
    id: crypto.randomUUID(),
    name,
    description,
    categoryId,
    cover: coverFile?.url || images[0]?.url || "",
    images: images.map(file => file.url!),
    picTotal: images.length,
    onlyHaveVideo: videos.length > 0 && !images.length,
    published: true,
    date: new Date().toISOString().slice(0, 10),
    updatedAt: new Date().toISOString(),
    ...(requestKey ? {requestKey} : {}),
    ...(videos.length ? { videoUrl: videos[0].url! } : {}),
    detail: {layout: 0 as const, showHeader: true, imageSavingAllowed: true, showCreatedAt: true, showViewCount: true, viewCount: 0, shareHomeVisible: true, ...home.workDefaults,
      media: files.map(file => ({id:file.id,type:file.mime.startsWith("image/")?0 as const:1 as const,url:file.url!,isCover:file.url===(coverFile?.url || images[0]?.url)}))},
  };
  if (Array.isArray(input.channelVideos)&&input.channelVideos.length) await changeWorkMedia(env,tenant,work,{media:[...files.map(file=>({url:file.url})),...input.channelVideos],...(coverFile?{cover:{url:coverFile.url}}:{})});
  if (input.cutCoverMediaId !== undefined || input.coverAspectRatio !== undefined) await changeWorkMedia(env,tenant,work,{...(input.cutCoverMediaId !== undefined ? {cutCover:{mediaId:input.cutCoverMediaId}} : {}),...(input.coverAspectRatio !== undefined ? {coverAspectRatio:input.coverAspectRatio} : {})});
  await changeWorkHeaderImage(env, tenant, work, input.headerImageMediaId);
  applyWorkSettings(home, work, input);
  if (work.published !== false && !ownerWork(work).accessPasswordEnabled && !home.covers.length && images.length) home.covers = [images[0].url!];
  if (work.published !== false && !ownerWork(work).accessPasswordEnabled && videos.length && !images.length && !home.videoUrl) {
    home.videoUrl = videos[0].url!;
    home.videoPoster = coverFile?.url || "";
  }
  home.works.unshift(work);
  return json({ ...(await saveHome(env, tenant, home)), work: ownerWork(work) }, 201);
}
async function changeCategories(request: Request, env: Env, tenant: Tenant, id?: string) {
  const home = JSON.parse(tenant.home_json) as HomePage;
  const category = id ? home.categories.find(item => item.id === id) : undefined;
  if (id && !category) throw new ApiError(404, "CATEGORY_NOT_FOUND", "分类不存在");
  if (request.method === "DELETE") {
    const removed = new Set<string>();
    const collect = (items: HomePage["categories"]) => items.forEach(item => {removed.add(item.id); if (item.children) collect(item.children);});
    collect([category!]);
    home.categories = home.categories.filter(item => item.id !== id);
    for (const work of home.works) {
      const previous = work.categoryIds || (work.categoryId ? [work.categoryId] : []);
      const names = work.categoryNames;
      work.categoryIds = previous.filter(value => !removed.has(value));
      if (work.categoryOrder) for (const key of removed) delete work.categoryOrder[key];
      work.categoryId = work.categoryIds[0] || "";
      work.categoryNames = work.categoryIds.map(value => workCategory(home.categories,value)?.name || names?.[previous.indexOf(value)] || "");
    }
  } else {
    const input = await body(request);
    requireValue(Object.keys(input).every(key => ["name", "coverMediaId", "recommendationId"].includes(key)), "分类字段无效");
    if (input.recommendationId !== undefined) {
      const recommendation=workRecommendations.find(item=>item.id===input.recommendationId);
      requireValue(!id && Object.keys(input).length===1 && recommendation, "推荐分类无效");
      input.name=recommendation.name;
    }
    const item = category || {id: crypto.randomUUID(), name: "", cover: ""};
    if (!category || input.name !== undefined) item.name = text(input.name, "分类名称", 12);
    if (input.coverMediaId !== undefined) {
      const [file] = await mediaByIds(env, tenant, [input.coverMediaId]);
      requireValue(file.mime.startsWith("image/") && file.expected_size <= 20 * MiB, "分类封面必须为20MB以内的图片");
      item.cover = file.url!;
    }
    if (!category) home.categories.unshift(item);
    for (const work of home.works) work.categoryNames = (work.categoryIds || (work.categoryId ? [work.categoryId] : [])).map((value, index) => workCategory(home.categories,value)?.name || work.categoryNames?.[index] || "");
  }
  return json(await saveHome(env, tenant, home), id ? 200 : 201);
}
async function changeCategoryOrder(request: Request, env: Env, tenant: Tenant) {
  const home = JSON.parse(tenant.home_json) as HomePage, input = await body(request);
  const ids = input.ids;
  requireValue(Object.keys(input).length === 1 && Array.isArray(ids) && ids.length === home.categories.length && new Set(ids).size === ids.length && ids.every(id => typeof id === "string" && home.categories.some(item => item.id === id)), "分类顺序无效，请刷新后重试");
  home.categories = ids.map(id => home.categories.find(item => item.id === id)!);
  return json(await saveHome(env, tenant, home));
}
async function resolveImages(env: Env, tenant: Tenant, references: unknown[], existing: string[], maximumBytes = 30_720_000, maximumImages = 21) {
  requireValue(references.every(value => value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 &&
    (typeof (value as Record<string, unknown>).mediaId === "string" || typeof (value as Record<string, unknown>).url === "string")), "封面图片引用无效");
  const ids = [...new Set(references.map(value => (value as Record<string, unknown>).mediaId).filter(id => id !== undefined))];
  const files = ids.length ? await mediaByIds(env, tenant, ids, maximumImages) : [];
  requireValue(files.every(file => file.mime.startsWith("image/")), "封面必须为本账号已确认的图片");
  if (files.some(file => file.expected_size > maximumBytes)) throw new ApiError(413, "FILE_TOO_LARGE", "图片超过允许的文件大小");
  function resolve(reference: Record<string, unknown>): string {
    if (reference.mediaId !== undefined) return files.find(file => file.id === reference.mediaId)!.url!;
    const requested = String(reference.url), address = imageAddress(requested);
    const url = existing.find(value => value && (value === requested || (address && imageAddress(value) === address)));
    requireValue(url, "旧封面不存在，请刷新后重试");
    return url;
  }
  return references.map(reference => resolve(reference as Record<string, unknown>));
}
async function updateCovers(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request), home = JSON.parse(tenant.home_json) as HomePage;
  requireValue(Object.keys(input).every(key => ["covers", "shareCover"].includes(key)), "封面字段无效");
  requireValue(Array.isArray(input.covers) && input.covers.length > 0 && input.covers.length <= 20, "请上传1至20张首页封面");
  const covers = input.covers as unknown[];
  const references = [...covers, ...(input.shareCover == null ? [] : [input.shareCover])];
  const resolved = await resolveImages(env, tenant, references, [...home.covers, home.shareCover || ""]);
  home.covers = resolved.slice(0, covers.length);
  if (input.shareCover !== undefined) home.shareCover = input.shareCover === null ? "" : resolved.at(-1)!;
  return json(await saveHome(env, tenant, home));
}
function imageAddress(value: string) {
  try {const url = new URL(value); url.search = ""; url.hash = ""; return url.href;}
  catch {return "";}
}
async function updateIntroduction(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request), home = JSON.parse(tenant.home_json) as HomePage;
  requireValue(Object.keys(input).length > 0 && Object.keys(input).every(key => ["title", "subtitle", "synopsis", "textAlign", "cover", "images"].includes(key)), "品牌介绍字段无效");
  const introduction = {...home.brandIntroduction || {cover: "", title: "品牌介绍", subtitle: "Brand Introduction"}};
  for (const [key, maximum] of [["title", 10], ["subtitle", 30], ["synopsis", 300]] as const) {
    if (input[key] === undefined) continue;
    if (key === "synopsis") {
      requireValue(typeof input[key] === "string" && (input[key].length <= maximum || input[key] === introduction[key]), "正文最多300字");
      introduction[key] = input[key] as string;
    } else introduction[key] = text(input[key], key, maximum, key === "title");
  }
  if (input.textAlign !== undefined) {
    requireValue(typeof input.textAlign === "string" && ["left", "center", "right"].includes(input.textAlign), "正文对齐方式无效");
    introduction.textAlign = input.textAlign as "left" | "center" | "right";
  }
  if (input.images !== undefined) requireValue(Array.isArray(input.images) && input.images.length <= 15, "最多上传15张详情图片");
  const images = (input.images || []) as unknown[], references = [...images, ...(input.cover == null ? [] : [input.cover])];
  const resolved = await resolveImages(env, tenant, references, [...introduction.images || [], introduction.cover || ""], 20 * MiB);
  if (input.images !== undefined) introduction.images = resolved.slice(0, images.length);
  if (input.cover !== undefined) introduction.cover = input.cover === null ? "" : resolved.at(-1)!;
  home.brandIntroduction = introduction;
  return json(await saveHome(env, tenant, home));
}
async function resolvePageVideo(env: Env, tenant: Tenant, input: unknown, existing: string, maximum: number) {
  if (input === null) return "";
  const reference = input as Record<string, unknown>;
  requireValue(reference && typeof reference === "object" && !Array.isArray(reference) && Object.keys(reference).length === 1, "视频引用无效");
  if (reference.mediaId === undefined) {
    requireValue(typeof reference.url === "string" && existing && imageAddress(reference.url) === imageAddress(existing), "视频不存在，请刷新后重试");
    return existing;
  }
  const [file] = await mediaByIds(env, tenant, [reference.mediaId]);
  requireValue(file.mime === "video/mp4", "请选择本账号已完成的MP4视频");
  if (maximum === 0) throw new ApiError(403, "VIDEO_NOT_IN_PLAN", "上传视频为会员专属服务，请开通后使用");
  if (file.expected_size > maximum) throw new ApiError(413, "FILE_TOO_LARGE", "视频大小超过当前套餐限制");
  return file.url!;
}
async function updateIntroductionVideo(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request), home = JSON.parse(tenant.home_json) as HomePage;
  requireValue(Object.keys(input).length === 1 && "video" in input, "视频字段无效");
  const introduction = {...home.brandIntroduction || {cover: "", title: "品牌介绍", subtitle: "Brand Introduction"}};
  introduction.videoUrl = await resolvePageVideo(env, tenant, input.video, introduction.videoUrl || "", introductionVideoLimits[tenant.plan]);
  home.brandIntroduction = introduction;
  return json(await saveHome(env, tenant, home));
}
async function updateHomeVideo(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request), home = JSON.parse(tenant.home_json) as HomePage;
  requireValue(Object.keys(input).length === 1 && "video" in input, "视频字段无效");
  const previous = home.videoUrl || "";
  home.videoUrl = await resolvePageVideo(env, tenant, input.video, previous, homeVideoLimit(tenant));
  if (home.videoUrl !== previous) home.videoPoster = "";
  return json(await saveHome(env, tenant, home));
}
async function updateWorkDisplay(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request);
  const allowed = ["layoutType", "classifyStyle", "opusShowPosition", "hideAll", "showHeaders"];
  requireValue(Object.keys(input).length > 0 && Object.keys(input).every(key => allowed.includes(key)), "作品展示字段无效");
  for (const [key, values] of [["layoutType", [0, 1, 2, 3, 4]], ["classifyStyle", [0, 1]], ["opusShowPosition", [0, 1, 2]]] as const) {
    if (input[key] !== undefined) requireValue(typeof input[key] === "number" && (values as readonly number[]).includes(input[key] as number), "作品展示选项无效");
  }
  for (const key of ["hideAll", "showHeaders"])
    if (input[key] !== undefined) requireValue(typeof input[key] === "boolean", "作品展示开关无效");
  const home = JSON.parse(tenant.home_json) as HomePage;
  home.workDisplay = {...workDisplay(home), ...input};
  if (input.opusShowPosition !== undefined) home.showWorkNames = input.opusShowPosition !== 2;
  return json({...await saveHome(env, tenant, home), config: home.workDisplay});
}
function requireServicePlan(tenant: Tenant) {
  if (tenant.plan === "basic")
    throw new ApiError(403, "SERVICE_PLAN_REQUIRED", "套餐为高级/专属版会员功能，请升级后使用");
}
async function saveService(request: Request, env: Env, tenant: Tenant, serviceId?: string) {
  requireServicePlan(tenant);
  const input = await body(request);
  const allowed = ["name", "amount", "deposit", "published", "description", "tips", "images", ...(serviceId ? [] : ["requestKey"])];
  requireValue(Object.keys(input).length > 0 && Object.keys(input).every(key => allowed.includes(key)), "套餐字段无效");
  const home = JSON.parse(tenant.home_json) as HomePage;
  const id = serviceId || (await sha(`${tenant.id}:service:${text(input.requestKey, "请求标识", 100)}`)).slice(0, 32);
  const existing = home.services.find(item => item.id === id);
  if (serviceId && !existing) throw new ApiError(404, "SERVICE_NOT_FOUND", "套餐不存在");
  const service: ServicePackage = {
    ...existing,
    id,
    name: existing?.name || "",
    amount: existing?.amount ?? null,
    deposit: existing?.deposit ?? null,
    description: existing?.description || "",
    tips: existing?.tips || "",
    cover: existing?.cover || "",
    images: existing?.images || (existing?.cover ? [existing.cover] : []),
    published: existing?.published !== false,
    createdAt: existing?.createdAt || now(),
  };
  for (const [key, maximum] of [["name", 18], ["description", 500], ["tips", 500]] as const) {
    if (input[key] !== undefined && input[key] !== existing?.[key])
      service[key] = text(input[key], key === "name" ? "套餐名称" : "补充说明", maximum, key === "name");
  }
  requireValue(Boolean(service.name), "请填写名称");
  for (const key of ["amount", "deposit"] as const) {
    if (input[key] === undefined) continue;
    const value = input[key];
    requireValue(value === null || (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER / 100 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001), "金额最多两位小数且不能为负数");
    service[key] = value as number | null;
  }
  if (input.published !== undefined) {
    requireValue(typeof input.published === "boolean", "公开状态无效");
    service.published = input.published;
  }
  if (input.images !== undefined) {
    requireValue(Array.isArray(input.images) && input.images.length > 0 && input.images.length <= 30, "请上传1至30张套餐图片");
    service.images = await resolveImages(env, tenant, input.images as unknown[], [...existing?.images || [], existing?.cover || ""], 20_480_000, 30);
    service.cover = service.images[0];
  }
  requireValue(Boolean(service.images?.length), "请上传图片描述");
  if (!serviceId && existing) {
    if (JSON.stringify(service) !== JSON.stringify(existing))
      throw new ApiError(409, "IDEMPOTENCY_CONFLICT", "本次套餐请求已保存且内容发生变化，请刷新后编辑");
    return json({home, service: existing, version: tenant.version});
  }
  if (existing) home.services[home.services.indexOf(existing)] = service;
  else home.services.unshift(service);
  return json({...await saveHome(env, tenant, home), service}, existing ? 200 : 201);
}
async function changeServiceOrder(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request), home = JSON.parse(tenant.home_json) as HomePage;
  requireValue(Object.keys(input).length === 1 && Array.isArray(input.ids) && input.ids.length === home.services.length, "套餐排序列表无效");
  const ids = input.ids as unknown[];
  requireValue(new Set(ids).size === ids.length && ids.every(id => typeof id === "string" && home.services.some(item => item.id === id)), "套餐排序列表无效");
  home.services = ids.map(id => home.services.find(item => item.id === id)!);
  home.serviceSort = 3;
  return json(await saveHome(env, tenant, home));
}
async function removeService(env: Env, tenant: Tenant, id: string) {
  const home = JSON.parse(tenant.home_json) as HomePage;
  if (!home.services.some(item => item.id === id)) return json({home, version: tenant.version, removed: false});
  home.services = home.services.filter(item => item.id !== id);
  return json({...await saveHome(env, tenant, home), removed: true});
}
async function updateServiceSettings(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request), home = JSON.parse(tenant.home_json) as HomePage;
  requireValue(Object.keys(input).length === 1 && typeof input.sort === "number" && [0, 1, 2, 3].includes(input.sort), "套餐排序方式无效");
  home.serviceSort = input.sort as HomePage["serviceSort"];
  return json(await saveHome(env, tenant, home));
}
async function updateHome(request: Request, env: Env, tenant: Tenant) {
  const input = await body(request),
    home = JSON.parse(tenant.home_json) as HomePage,
    allowed = [
      "name",
      "synopsis",
      "phone",
      "wechat",
      "address",
      "district",
      "templateId",
      "showWorkNames",
      "published",
      "logoMediaId",
      "qrCodeMediaId",
      "redbookQrMediaId",
      "douyinQrMediaId",
      "finderUserName",
      "latitude",
      "longitude",
    ];
  requireValue(
    Object.keys(input).every((key) => allowed.includes(key)),
    "包含不支持的主页字段",
  );
  for (const key of [
    "name",
    "synopsis",
    "phone",
    "wechat",
    "address",
    "district",
  ] as const)
    if (input[key] !== undefined)
      home[key] = text(
        input[key],
        key,
        key === "synopsis" ? 1000 : 200,
        key === "name",
      );
  if (input.templateId !== undefined) {
    requireValue(
      Number.isInteger(input.templateId) &&
        Number(input.templateId) >= 1 &&
        Number(input.templateId) <= 10,
      "模板编号无效",
    );
    home.templateId = input.templateId as HomePage["templateId"];
    const template = templateCatalog.find(item => item.id === home.templateId)!;
    requireTemplateAccess(tenant, template);
  }
  if (input.phone !== undefined) {
    try {home.phone = normalizeContactPhones(home.phone.split(","));}
    catch (failure) {throw new ApiError(400, "CONTACT_PHONE_INVALID", (failure as Error).message);}
  }
  if (input.finderUserName !== undefined) {
    const value = input.finderUserName;
    requireValue(typeof value === "string" && value.length <= 140 && (!value || value.startsWith("sph")), "视频号格式有误");
    home.finderUserName = value;
  }
  if (input.latitude !== undefined || input.longitude !== undefined) {
    const {latitude, longitude} = input;
    requireValue((latitude === null && longitude === null) ||
      (typeof latitude === "number" && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
       typeof longitude === "number" && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180), "地址坐标无效");
    home.latitude = latitude as number | null;
    home.longitude = longitude as number | null;
  }
  for (const [inputKey, homeKey] of [["logoMediaId", "logo"], ["qrCodeMediaId", "qrCode"], ["redbookQrMediaId", "redbookQr"], ["douyinQrMediaId", "douyinQr"]] as const) {
    if (input[inputKey] === undefined) continue;
    if (homeKey !== "logo" && input[inputKey] === null) home[homeKey] = "";
    else {
      const [file] = await mediaByIds(env, tenant, [input[inputKey]]);
      requireValue(file.mime.startsWith("image/"), "品牌图片必须是当前账号已确认的图片");
      if (file.expected_size > 20 * MiB)
        throw new ApiError(413, "FILE_TOO_LARGE", "品牌图片不能超过20MB");
      home[homeKey] = file.url!;
    }
  }
  if (input.showWorkNames !== undefined) {
    requireValue(
      typeof input.showWorkNames === "boolean",
      "显示名称格式不正确",
    );
    home.showWorkNames = input.showWorkNames;
    if (home.workDisplay)
      home.workDisplay.opusShowPosition = input.showWorkNames
        ? (home.workDisplay.opusShowPosition === 2 ? 0 : home.workDisplay.opusShowPosition)
        : 2;
  }
  let published = tenant.published;
  if (input.published !== undefined) {
    requireValue(typeof input.published === "boolean", "发布状态不正确");
    published = input.published ? 1 : 0;
  }
  return json(await saveHome(env, tenant, home, published));
}
async function updateNavigation(request: Request, env: Env, tenant: Tenant, id: string) {
  const input = await body(request);
  requireValue(Object.keys(input).length > 0 && Object.keys(input).every(key => ["name", "enabled"].includes(key)), "菜单字段无效");
  const home = JSON.parse(tenant.home_json) as HomePage;
  const menus = navigationMenus(home), menu = menus.find(item => item.id === id);
  if (!menu) throw new ApiError(404, "MENU_NOT_FOUND", "菜单不存在");
  if (input.name !== undefined) menu.name = text(input.name, "菜单名称", 5);
  if (input.enabled !== undefined) {
    requireValue(typeof input.enabled === "boolean", "菜单启用状态无效");
    requireValue(input.enabled || !menu.fixed, "固定菜单不可停用");
    if (input.enabled && !menu.enabled) {
      requireValue(menus.filter(item => item.enabled).length < 5, "最多启用5个菜单");
      if (menu.kind === "services" && tenant.plan === "basic")
        throw new ApiError(403, "MENU_PLAN_REQUIRED", "套餐功能为高级版及以上会员权益，请开通后启用");
    }
    menu.enabled = input.enabled;
  }
  home.menus = menus;
  if (menu.kind === "works" && menu.fixed) home.workTitle = menu.name;
  if (menu.kind === "services") home.serviceTitle = menu.name;
  const saved = await saveHome(env, tenant, home);
  return json({items: menus, version: saved.version});
}
export async function cleanup(env: Env) {
  await cleanupClosedAccounts(env);
  await cleanupSessions(env.DB);
  await env.DB.prepare("DELETE FROM selection_access WHERE expires_at<=?").bind(now()).run();
  if (!mediaConfigured(env)) return;
  await cleanupAbandonedUploads(env);
  await cleanupReleasedMedia(env);
  const rows = await env.DB.prepare(
    "SELECT * FROM uploads WHERE expires_at<? AND (lease_until IS NULL OR lease_until<?) AND status IN ('reserved','complete') ORDER BY expires_at LIMIT 30",
  )
    .bind(now() - 300, now())
    .all<Upload>();
  for (const row of rows.results) {
    await removeObject(env, row.staging_key);
    if (row.status === "reserved") {
      await removeObject(env, row.object_key);
      await env.DB.prepare(
        "UPDATE uploads SET status='expired' WHERE id=? AND status='reserved'",
      )
        .bind(row.id)
        .run();
    } else
      await env.DB.prepare("UPDATE uploads SET expires_at=? WHERE id=?")
        .bind(now() + 365 * 86400, row.id)
        .run();
  }
}
async function route(request: Request, env: Env) {
  const path = new URL(request.url).pathname;
  if (path === "/health" && request.method === "GET") {
    await env.DB.prepare("SELECT 1").first();
    return json({
      ok: true,
      version: env.API_VERSION,
      service: `${APP_NAME_EN}-api`,
      environment: env.APP_ENV,
      media: {
        storage: "tencent-cos",
        delivery: "tencent-cdn",
        configured: mediaConfigured(env),
      },
      wechatConfigured: Boolean(env.WECHAT_APP_ID && env.WECHAT_APP_SECRET),
    });
  }
  if (path === "/v1/auth/desktop-wechat" && request.method === "POST") return json(await createDesktopLogin(request, env, await body(request)), 201);
  const desktopWechat = path.match(/^\/v1\/auth\/desktop-wechat\/([a-f0-9]{32})\/(scan|confirm|poll|cancel|deny)$/);
  if (desktopWechat && request.method === "POST") {
    const [, id, action] = desktopWechat;
    if (action === "deny") return json(await denyDesktopLogin(env, id));
    if (action === "scan") return json(await scanDesktopLogin(env, id));
    if (action === "confirm") return json(await decideDesktopLogin(env, await tenantFor(request, env), id, await body(request)));
    if (action === "poll") return json(await pollDesktopLogin(env, id, await body(request)));
    return json(await cancelDesktopLogin(env, id, await body(request)));
  }
  if (path === "/v1/auth/access-code" && request.method === "POST")
    return redeem(request, env);
  if (path === "/v1/auth/password" && request.method === "POST")
    return json(await passwordLogin(request, env, await body(request)));
  if (["/v1/auth/sms/code", "/v1/auth/sms"].includes(path) && request.method === "POST")
    throw new ApiError(503, "SMS_NOT_CONFIGURED", "短信服务尚未配置");
  const legal = path.match(/^\/v1\/public\/legal\/(terms|privacy)$/);
  if (legal && request.method === "GET") {
    const document = await env.DB.prepare("SELECT id,title,html,version FROM legal_documents WHERE id=?").bind(legal[1]).first();
    return json(document || legalDocuments[legal[1] as "terms" | "privacy"]);
  }
  if (path === "/v1/public/templates" && request.method === "GET")
    return json(templateCatalog);
  const systemAssetName = path.match(/^\/v1\/public\/system-assets\/([^/]+)$/)?.[1];
  if (systemAssetName && request.method === "GET" && Object.hasOwn(systemAssets, systemAssetName))
    return json({image: systemAssets[systemAssetName as keyof typeof systemAssets]});
  if (path === "/v1/public/example-categories" && request.method === "GET")
    return json(await exampleCategories(env));
  if (path === "/v1/public/official-account-guide" && request.method === "GET")
    return json(officialAccountGuide);
  if (path === "/v1/public/examples" && request.method === "GET")
    return json(await examplePage(env, new URL(request.url)));
  if (path === "/v1/public/guide" && request.method === "GET")
    return json(guideAssets);
  if (path === "/v1/public/home-introduction" && request.method === "GET")
    return json(homeIntroduction);
  if (path === "/v1/public/navigation-guide" && request.method === "GET")
    return json(navigationGuide);
  if (path === "/v1/auth/wechat" && request.method === "POST")
    return json(await wechatLogin(request, env, await body(request)));
  if (path === "/v1/auth/logout" && request.method === "POST") {
    await tenantFor(request, env);
    await revokeSession(env.DB,await sha(request.headers.get("authorization")!.slice(7)));
    return json({ ok: true });
  }
  const visitorHome = path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})(?:\/|$)/);
  let visitorActor: string | undefined;
  if (visitorHome) {
    if (request.headers.has("authorization")) {
      try {visitorActor = (await tenantFor(request, env)).id;}
      catch (failure) {if (!(failure instanceof ApiError && failure.status === 401)) throw failure;}
    }
    await requireVisitorAccess(env, visitorHome[1], visitorActor);
  }
  const publicMatch = path.match(
    /^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})$/,
  );
  if (publicMatch && request.method === "GET") {
    const cards=new URL(request.url).searchParams.get("view")==="cards";
    const home=await publishedHome(env,publicMatch[1],visitorActor,cards);
    return json(cards?{...home,worksPaged:true}:home);
  }
  const publicWork=path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})\/works(?:\/([a-zA-Z0-9_-]{1,100}))?$/);
  if(publicWork && request.method==="GET") {
    const [,homeId,workId]=publicWork;
    const home=await publishedHome(env,homeId,visitorActor,true);
    if(workId) {
      const entry=await env.DB.readReplica(db=>loadWork(db,homeId,workId,true));
      if(!entry) throw new ApiError(404,"WORK_NOT_FOUND","作品不存在或已隐藏");
      return json({work:watermarkedHome({...home,works:[visitorWork(entry.work)]}).works[0]});
    }
    const params=new URL(request.url).searchParams;
    const result=await env.DB.readReplica(db=>pageWorks(db,homeId,{public:true,limit:Number(params.get("limit") || 30),cursor:params.get("cursor") || undefined,category:params.get("category") || "",query:params.get("query") || "",collection:params.get("collection") || ""}));
    return json({...result,items:watermarkedHome({...home,works:result.items.map(visitorWork)}).works});
  }
  const publicBooking = path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})\/(booking-options|bookings)(?:\/([a-zA-Z0-9_-]{1,80}))?$/);
  if (publicBooking) {
    const [,owner,resource,id] = publicBooking;
    if (resource === "booking-options" && !id && request.method === "GET") return json(await bookingOptions(env,owner,new URL(request.url).searchParams));
    const actor = (await tenantFor(request,env)).id;
    if (resource === "bookings" && !id && request.method === "POST") return json(await createBooking(env,owner,actor,await body(request)),201);
    if (resource === "bookings" && !id && request.method === "GET") return json(await bookingList(env,owner,new URL(request.url).searchParams,actor));
    if (resource === "bookings" && id && request.method === "PATCH") return json(await updateBooking(env,owner,id,await body(request),actor));
  }
  const publicSchedule = path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})\/schedules$/);
  if (publicSchedule && request.method === "GET") return json(await publicSchedules(env, publicSchedule[1]));
  const workUnlock = path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})\/works\/([a-zA-Z0-9_-]{1,100})\/unlock$/);
  if (workUnlock && request.method === "POST") return json(await unlockWork(request, env, workUnlock[1], workUnlock[2], await body(request), visitorActor));
  const likesShare = path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})\/likes\/([a-f0-9]{64})$/);
  if (likesShare && request.method === "GET")
    return json(await sharedLikes(env, likesShare[1], likesShare[2], new URL(request.url)));
  const visit = path.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})\/visits$/);
  if (visit && request.method === "POST") {
    const result = await recordVisit(env, visit[1], await body(request), visitorActor);
    return json(result, result.duplicate ? 200 : 201);
  }
  const publicSelectionRoute = path.match(/^\/v1\/public\/selections\/([a-f0-9]{32})(?:\/(unlock|submit|photos|download))?$/);
  if (publicSelectionRoute) {
    const [, key, action] = publicSelectionRoute;
    if (!action && request.method === "GET") return json(await publicSelection(request, env, key, new URL(request.url)));
    if (action === "unlock" && request.method === "POST") return json(await unlockSelection(request, env, key, await body(request)));
    if (action === "submit" && request.method === "POST") return json(await submitSelection(request, env, key, await body(request, false, SELECTION_SUBMIT_BODY_LIMIT)));
    if (action === "photos" && request.method === "POST") return json(await selectionDraftPhotos(request, env, key, await body(request, false, SELECTION_DRAFT_BODY_LIMIT)));
    if (action === "download" && request.method === "POST") return json(await downloadSelectionPhoto(request, env, key, await body(request)));
  }
  if (path.startsWith("/v1/desktop/")) {
    const endpoint = path.slice('/v1/desktop/'.length);
    const input = request.method === 'GET' ? Object.fromEntries(new URL(request.url).searchParams) : await body(request, true);
    if (endpoint === 'userAppVersionRecord/add' && request.method === 'POST') {
      observe(env, 'info', 'desktop.client.version');
      return json({code: 200, data: true, msg: '已记录客户端启动'});
    }
    if (['user/sendPhoneVerificationCode', 'staff/login'].includes(endpoint)) throw new ApiError(503, 'DESKTOP_CAPABILITY_UNAVAILABLE', '此登录方式尚未配置，请使用主账号密码登录');
    if (endpoint === 'user/login' && request.method === 'POST') {
      requireValue(Number(input.loginType) === 0, '短信登录尚未配置，请使用密码登录');
      const login = await passwordLogin(request, env, {phone: input.phone, password: input.passWord, agreementAccepted: true});
      const tenant = await tenantFor(new Request(request.url, {headers: {authorization: 'Bearer ' + login.token}}), env);
      const profile = await desktopRequest(env, tenant, 'user/getCurrentLogin', {}, 'GET');
      return json({code: 200, data: {...login, userBaseInfo: profile.data, staffInfo: null}, msg: '登录成功'});
    }
    return json(await desktopRequest(env, await tenantFor(request, env), endpoint, input, request.method));
  }
  if (path === "/v1/admin/accounts" && request.method === "GET")
    return json(await adminAccounts(env, await tenantFor(request, env), new URL(request.url)));
  if (path === "/v1/admin/settings" && ["GET", "PATCH"].includes(request.method))
    return json(await platformSettings(env, await tenantFor(request, env), request.method === "PATCH" ? await body(request) : undefined));
  const adminSection = path.match(/^\/v1\/admin\/(payments|referrals|feedback)$/);
  if (adminSection && request.method === "GET")
    return json(await adminOverview(env, await tenantFor(request, env), adminSection[1] as "payments" | "referrals" | "feedback", new URL(request.url)));
  if (["/v1/admin/resources/cos", "/v1/admin/resources/cdn"].includes(path) && request.method === "GET")
    return json(await adminResources(env, await tenantFor(request, env), path.endsWith("/cos") ? "cos" : "cdn"));
  const adminAccount = path.match(/^\/v1\/admin\/accounts\/([a-zA-Z0-9_-]{1,80})$/);
  if (adminAccount && request.method === "PATCH")
    return json(await updateAdminAccount(env, await tenantFor(request, env), adminAccount[1], await body(request)));
  const publicInvite = path.match(/^\/v1\/collaboration\/invitations\/([a-f0-9]{64})$/);
  if (publicInvite && request.method === "GET") return json(await collaborationInvitation(env, publicInvite[1]));
  if (path.startsWith("/v1/me")) {
    const tenant = await tenantFor(request, env);
    if (path === "/v1/me/collaboration/workspaces" && request.method === "GET") return json(await collaborationWorkspaces(env,tenant));
    if (path === "/v1/me/collaboration/switch" && request.method === "POST") return json(await switchWorkspace(env,tenant,await body(request)));
    if (path === "/v1/me/collaboration/invitations" && request.method === "POST") return json(await createCollaborationInvitation(env,tenant,await body(request)),201);
    const acceptInvite=path.match(/^\/v1\/me\/collaboration\/invitations\/([a-f0-9]{64})\/accept$/);
    if (acceptInvite && request.method === "POST") return json(await acceptCollaborationInvitation(env,tenant,acceptInvite[1]));
    const invitation=path.match(/^\/v1\/me\/collaboration\/invitations\/([a-f0-9]{32})$/);
    if (invitation && request.method === "DELETE") return json(await revokeCollaborationInvitation(env,tenant,invitation[1]));
    const member=path.match(/^\/v1\/me\/collaboration\/members\/([a-zA-Z0-9_-]{1,80})$/);
    if (member && ["PATCH","DELETE"].includes(request.method)) return json(await updateCollaborationMember(env,tenant,member[1],request.method === "PATCH" ? await body(request) : undefined));

    if (path === "/v1/me/payment-quote" && request.method === "GET") return json(paymentQuote(env, tenant, new URL(request.url).searchParams.get("productId") || ""));
    if (path === "/v1/me/membership-payment-code" && request.method === "GET") {
      const query = new URL(request.url).searchParams;
      return json(await membershipPaymentCode(env, tenant, query.get("productId") || "", Number(query.get("expectedTotalFen"))));
    }
    if (path === "/v1/me/payment-orders" && request.method === "GET") return json(await paymentOrders(env, tenant.id));
    if (path === "/v1/me/payment-orders" && request.method === "POST") return json(await createPaymentOrder(env, tenant, await body(request)), 201);
    const paymentOrder = path.match(/^\/v1\/me\/payment-orders\/([a-f0-9]{32})$/);
    if (paymentOrder && request.method === "GET") return json(await checkPaymentOrder(env, tenant.id, paymentOrder[1]));
    if (path === "/v1/me/web-client" && request.method === "GET") return json({url: await webClientUrl(env)});
    if (path === "/v1/me/desktop-downloads" && request.method === "GET") return json(await desktopDownloads());
    if (path === "/v1/me/wechat-reminders" && request.method === "GET") return json(await reminderSettings(env, tenant));
    if (path === "/v1/me/wechat-reminders" && request.method === "PATCH") return json(await updateReminderSettings(env, tenant, await body(request)));
    if (path === "/v1/me/wechat-reminders/authorize" && request.method === "POST") return json(await authorizeReminder(env, tenant, await body(request)));
    if (path === "/v1/me/wechat-reminders/history" && request.method === "GET") return json(await reminderHistory(env, tenant));
    const selectionRoute = path.match(/^\/v1\/me\/selections(?:\/([a-zA-Z0-9_-]{1,100}))?(?:\/(status|share))?$/);
    if (selectionRoute) {
      const [, id, action] = selectionRoute;
      if (!id && request.method === "GET") return json(await selectionList(env, tenant, new URL(request.url)));
      if (!id && request.method === "POST") return json(await saveSelection(env, tenant, await body(request)), 201);
      if (id && !action && request.method === "GET") return json(await selectionDetail(env, tenant, id));
      if (id && !action && request.method === "PATCH") return json(await saveSelection(env, tenant, await body(request), id));
      if (id && action === "status" && request.method === "PATCH") return json(await changeSelectionStatus(env, tenant, id, await body(request)));
      if (id && action === "share" && request.method === "POST") return json(await selectionShare(env, tenant, id));
    }
    if (path === "/v1/me/visitor-settings" && request.method === "GET") return json(await visitorSettings(env, tenant.id));
    if (path === "/v1/me/visitor-settings" && request.method === "PATCH") return json(await updateVisitorSettings(env, tenant, await body(request)));
    if (path === "/v1/me/visitor-blocks" && request.method === "GET") return json(await visitorBlocks(env, tenant));
    if (path === "/v1/me/visitor-blocks" && request.method === "POST") return json(await blockVisitor(env, tenant, await body(request)));
    const visitorBlock = path.match(/^\/v1\/me\/visitor-blocks\/([a-zA-Z0-9_-]{1,80})$/);
    if (visitorBlock && request.method === "DELETE") return json(await unblockVisitor(env, tenant, visitorBlock[1]));
    if (path === "/v1/me/notifications/summary" && request.method === "GET") return json(await notificationSummary(env, tenant));
    if (path === "/v1/me/notifications" && request.method === "GET") return json(await notificationList(env, tenant, new URL(request.url)));
    if (path === "/v1/me/notifications/read" && request.method === "POST") return json(await readNotifications(env, tenant, await body(request)));
    if (path === "/v1/me/follows/summary" && request.method === "GET") return json(await followSummary(env, tenant.id));
    if (path === "/v1/me/follows" && request.method === "GET") return json(await followList(env, tenant.id, new URL(request.url)));
    const followHome = path.match(/^\/v1\/me\/follows\/home\/([a-zA-Z0-9_-]{1,80})$/)?.[1];
    if (followHome && request.method === "GET") return json(await followState(env, tenant.id, followHome));
    if (followHome && request.method === "PATCH") return json(await changeFollow(env, tenant.id, followHome, await body(request)));
    if(path==="/v1/me/media/releases" && request.method==="POST") return json(await requestMediaRelease(env,tenant,await body(request)),202);
    if (path === "/v1/me/feedback/images" && request.method === "POST")
      return json(await reserveFeedbackImage(env, tenant, await body(request)), 201);
    const feedbackImage = path.match(/^\/v1\/me\/feedback\/images\/([a-f0-9-]{36})\/complete$/);
    if (feedbackImage && request.method === "POST") return json(await completeFeedbackImage(env, tenant, feedbackImage[1]));
    if (path === "/v1/me/feedback" && request.method === "POST") {
      const feedback = await submitFeedback(env, tenant, await body(request));
      return json(feedback, feedback.duplicate ? 200 : 201);
    }
    if (path === "/v1/me/storage" && request.method === "GET") return json(await storageInfo(env, tenant));
    if (path === "/v1/me/storage/requests" && request.method === "POST") return json(await requestStorage(env, tenant, await body(request)));
    const storageRequest = path.match(/^\/v1\/me\/storage\/requests\/([a-f0-9]{24})$/);
    if (storageRequest && request.method === "DELETE") return json(await cancelStorage(env, tenant, storageRequest[1]));
    if (path === "/v1/me/account/security" && request.method === "GET")
      return json(await accountSecurity(env, tenant, new URL(request.url).searchParams.get("phone") || ""));
    if (path === "/v1/me/account/password" && request.method === "PATCH")
      return json(await changeAccountPassword(env, tenant, await body(request)));
    if (path === "/v1/me/account/closure" && request.method === "POST")
      return json(await requestAccountClosure(env, tenant, await body(request)));
    if (["/v1/me/account/mobile", "/v1/me/account/sms/code"].includes(path) && request.method === "POST")
      throw new ApiError(503, "SMS_NOT_CONFIGURED", "短信服务尚未开通，暂时无法换绑手机号或找回密码");
    const bookings = path.match(/^\/v1\/me\/bookings(?:\/([a-zA-Z0-9_-]{1,80}))?$/);
    if (bookings) {
      const id=bookings[1];
      if (!id && request.method === "GET") return json(await bookingList(env,tenant.id,new URL(request.url).searchParams));
      if (id && request.method === "GET") return json(await getBooking(env,tenant.id,id));
      if (id && request.method === "PATCH") return json(await updateBooking(env,tenant.id,id,await body(request)));
    }
    const schedule = path.match(/^\/v1\/me\/schedules(?:\/(types|settings))?(?:\/([a-zA-Z0-9_-]{1,80}))?$/);
    if (schedule) return json(await scheduleRequest(env, tenant, schedule[1] || "schedule", schedule[2], request.method, ["GET", "DELETE"].includes(request.method) ? {} : await body(request), new URL(request.url).searchParams));
    const workAccess = path.match(/^\/v1\/me\/work-access\/([a-zA-Z0-9_-]{1,80})\/([a-zA-Z0-9_-]{1,100})$/);
    if (workAccess && request.method === "GET")
      return json(await rememberedWorkAccess(env, tenant.id, workAccess[1], workAccess[2]));
    if (workAccess && request.method === "POST")
      return json(await unlockWork(request, env, workAccess[1], workAccess[2], await body(request), tenant.id));
    if (path === "/v1/me" && request.method === "GET") {
      const claimed = await claimReferralRewards(env, tenant.id);
      return json(account(claimed.meta.changes ? await tenantFor(request, env) : tenant, env));
    }
    if (path === "/v1/me/referrals" && request.method === "GET")
      return json(await referralInfo(env, tenant, Number(new URL(request.url).searchParams.get("page") || 1)));
    if (path === "/v1/me/home-code" && request.method === "GET")
      return json(await homeCode(env, tenant));
    if (path === "/v1/me/collaboration" && request.method === "GET")
      return json(await collaborationInfo(env, tenant));
    if (path === "/v1/me/official-account-paths" && request.method === "GET")
      return json(officialAccountPaths(tenant));
    if (path === "/v1/me/photo-calendar" && request.method === "GET")
      return json(photoCalendar(tenant));
    if (path === "/v1/me/watermark" && request.method === "GET")
      return json(watermarkInfo(tenant));
    if (path === "/v1/me/watermark/preview" && request.method === "POST") {
      const config = validateWatermark(await body(request), true);
      return json({url: watermarkPreview(config)});
    }
    if (path === "/v1/me/watermark" && request.method === "PATCH") {
      requireWatermarkMember(tenant);
      const config = validateWatermark(await body(request));
      const home = JSON.parse(tenant.home_json) as HomePage;
      home.watermark = config;
      const saved = await saveHome(env, tenant, home);
      return json({...saved, config, previewUrl: watermarkPreview(config)});
    }
    const likes = path.match(/^\/v1\/me\/likes\/([a-zA-Z0-9_-]{1,80})(?:\/(states|share))?$/);
    if (likes && request.method === "GET" && likes[2] !== "share")
      return json(likes[2] === "states" ? await likeStates(env, tenant.id, likes[1]) : await likesList(env, tenant.id, likes[1], new URL(request.url)));
    if (likes && request.method === "POST" && likes[2] === "share")
      return json(await prepareLikesShare(env, tenant.id, likes[1]));
    const like = path.match(/^\/v1\/me\/likes\/([a-zA-Z0-9_-]{1,80})\/(work|service)\/([a-zA-Z0-9_-]{1,100})$/);
    if (like && request.method === "PATCH")
      return json(await changeLike(env, tenant.id, like[1], like[2] as "work" | "service", like[3], await body(request)));
    if (path === "/v1/me/visitors" && request.method === "GET")
      return json(await visitorReport(env, tenant, new URL(request.url)));
    if (path === "/v1/me/home" && request.method === "PATCH")
      return updateHome(request, env, tenant);
    if (path === "/v1/me/categories" && request.method === "POST")
      return changeCategories(request, env, tenant);
    if (path === "/v1/me/categories/order" && request.method === "PATCH")
      return changeCategoryOrder(request, env, tenant);
    const category = path.match(/^\/v1\/me\/categories\/([a-zA-Z0-9_-]{1,100})$/);
    if (category && ["PATCH", "DELETE"].includes(request.method))
      return changeCategories(request, env, tenant, category[1]);
    if (path === "/v1/me/covers" && request.method === "PATCH")
      return updateCovers(request, env, tenant);
    if (path === "/v1/me/introduction" && request.method === "PATCH")
      return updateIntroduction(request, env, tenant);
    if (path === "/v1/me/introduction/video" && request.method === "PATCH")
      return updateIntroductionVideo(request, env, tenant);
    if (path === "/v1/me/home/video" && request.method === "PATCH")
      return updateHomeVideo(request, env, tenant);
    if (path === "/v1/me/work-display" && request.method === "GET")
      return json({config: workDisplay(JSON.parse(tenant.home_json) as HomePage), options: workDisplayOptions, version: tenant.version});
    if (path === "/v1/me/work-display" && request.method === "PATCH")
      return updateWorkDisplay(request, env, tenant);
    if (path === "/v1/me/service-settings" && request.method === "PATCH")
      return updateServiceSettings(request, env, tenant);
    if (path === "/v1/me/services/order" && request.method === "PATCH")
      return changeServiceOrder(request, env, tenant);
    if (path === "/v1/me/services" && request.method === "POST")
      return saveService(request, env, tenant);
    if (path === "/v1/me/services" && request.method === "GET") {
      const home = JSON.parse(tenant.home_json) as HomePage;
      const url = new URL(request.url), page = Number(url.searchParams.get("page") || 1);
      requireValue(Number.isSafeInteger(page) && page > 0, "页码无效");
      const name = url.searchParams.get("name") || "";
      const items = servicePackages(home).filter(item => item.name.toLocaleLowerCase().includes(name.toLocaleLowerCase()));
      return json({items: items.slice((page - 1) * 10, page * 10), total: items.length, sort: home.serviceSort || 0});
    }
    const service = path.match(/^\/v1\/me\/services\/([a-zA-Z0-9_-]{1,80})$/);
    if (service && request.method === "PATCH")
      return saveService(request, env, tenant, service[1]);
    if (service && request.method === "DELETE")
      return removeService(env, tenant, service[1]);
    if (service && request.method === "GET") {
      const home = JSON.parse(tenant.home_json) as HomePage;
      const item = home.services.find(item => item.id === service[1]);
      if (!item) throw new ApiError(404, "SERVICE_NOT_FOUND", "套餐不存在");
      return json(item);
    }
    if (path === "/v1/me/navigation" && request.method === "GET")
      return json({items: navigationMenus(JSON.parse(tenant.home_json) as HomePage), version: tenant.version});
    const menu = path.match(/^\/v1\/me\/navigation\/([a-zA-Z0-9_-]{1,80})$/);
    if (menu && request.method === "PATCH")
      return updateNavigation(request, env, tenant, menu[1]);
    if (path === "/v1/me/work-settings" && request.method === "PATCH")
      return changeWorkGeneral(request, env, tenant);
    if (path === "/v1/me/works/order" && request.method === "PATCH")
      return changeWorkOrder(request, env, tenant);
    if (path === "/v1/me/works" && request.method === "POST")
      return createWork(request, env, tenant);
    const work = path.match(/^\/v1\/me\/works\/([a-zA-Z0-9_-]{1,100})$/);
    if (work && ["PATCH", "DELETE"].includes(request.method)) return changeWork(request, env, tenant, work[1]);
    if (path === "/v1/me/uploads" && request.method === "POST")
      return reserveUpload(request, env, tenant);
    const complete = path.match(
      /^\/v1\/me\/uploads\/([a-f0-9-]{36})\/complete$/,
    );
    if (complete && request.method === "POST")
      return completeUpload(env, tenant, complete[1]);
  }
  throw new ApiError(404, "NOT_FOUND", "接口不存在");
}
function desktopCors(request: Request, response: Response, env: Env): Response {
  const origin = request.headers.get('origin') || '';
  const allowed = ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost', ...(env.DESKTOP_ORIGINS || '').split(',')];
  if (env.APP_ENV !== 'production' && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) allowed.push(origin);
  if (!origin || !allowed.includes(origin)) return response;
  const headers = new Headers(response.headers);
  headers.set('access-control-allow-origin', origin); headers.set('vary', 'Origin');
  headers.set('access-control-allow-methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  headers.set('access-control-allow-headers', 'Authorization,Content-Type,X-Selection-Access');
  return new Response(response.body, {status: response.status, headers});
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const response = request.method === 'OPTIONS' ? new Response(null, {status: 204}) : await route(request, env);
      return desktopCors(request, response, env);
    } catch (error) {
      if (error instanceof ApiError) {
        observe(env, error.status >= 500 ? "error" : "warn", "business.request.failed", {errorCode: error.code, statusCode: error.status,
          ...(error.status >= 500 ? {err: error} : {})});
        return desktopCors(request, json({error: {code: error.code, message: error.message}}, error.status), env);
      }
      if (env.OBS) observe(env, "error", "business.request.failed", {errorCode: "INTERNAL_ERROR", err: error});
      else console.error(JSON.stringify({event: "business.request.failed", err: safeError(error, [env.COS_SECRET_KEY || "", env.WECHAT_APP_SECRET || ""])}));
      return json(
        {
          error: { code: "INTERNAL_ERROR", message: "服务暂时不可用，请重试" },
        },
        500,
      );
    }
  },

};
