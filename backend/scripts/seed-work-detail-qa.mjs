import {readFile, writeFile, chmod} from "node:fs/promises";
import {randomBytes, createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {Miniflare, convertV4MiniflareOptions} from "miniflare";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0) throw Error("请先停止8787服务，保留数据库串行写入");
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const records = JSON.parse(await readFile(".tmp/work-detail-public-reference.json", "utf8"));
const lightId = "qa-work-detail-20261105", darkId = "qa-work-detail-dark-20261105";
function normalize(record, id) {
  const raw = record.data;
  if (!raw || raw.openAccessPassword !== 1) throw Error("仅导入公开无密码的示例，访问口令不进入新版数据");
  return {id, name: raw.name, description: raw.describe || "", cover: raw.coverUrl, categoryId: String(raw.opusClassifyInfo?.[0]?.classifyId || ""),
    categoryIds: (raw.opusClassifyInfo || []).map(item => String(item.classifyId)), categoryNames: (raw.opusClassifyInfo || []).map(item => item.opusClassifyName),
    date: raw.showCreateTime || "", images: raw.opusDetailsInfos.filter(item => item.type === 0).map(item => item.url),
    detail: {layout: raw.picLayout || 0, showHeader: Number(raw.showHeader) === 0, imageSavingAllowed: raw.isAllowSave === 0,
      showCreatedAt: raw.isShowCreateTime === 0, showViewCount: record.settings?.isShowPageView === 0, viewCount: raw.visitorsNumber || 0,
      shareHomeVisible: record.settings?.isShowMore === 0, videoCover: raw.videoCoverUrl || "",
      media: raw.opusDetailsInfos.map(item => ({id: String(item.id), type: item.type, url: item.url, aspectRatio: item.aspectRatio, isCover: Boolean(item.isCover), poster: item.picZipUrl || "", feedId: item.spId || ""}))}};
}
const base = normalize(records.find(item => item.templateId === 3), "original");
const body = base.detail.media.filter(item => item.type === 0);
const many = records.flatMap(record => normalize(record, "source").detail.media).filter(item => item.type === 0);
const unique = [...new Map(many.map(item => [item.url, item])).values()];
if (unique.length <= 20) throw Error("分页用例需要20张以上不同图片");
const variants = [base,
  {...base, id: "waterfall", detail: {...base.detail, layout: 1, showHeader: false}},
  {...base, id: "composition", detail: {...base.detail, layout: 2, showHeader: false}},
  {...base, id: "single", description: "单图描述展开验收。".repeat(14), images: [body[0].url], detail: {...base.detail, media: [body[0]]}},
  {...base, id: "paged", images: unique.map(item => item.url), detail: {...base.detail, showHeader: false, media: unique.map((item, index) => ({...item, id: `page-${index}`, isCover: false}))}},
];
const homes = [{...references["reference-3"], id: lightId, works: variants},
  {...references["reference-6"], id: darkId, works: [normalize(records.find(item => item.templateId === 6), "dark")]}];
const mf = new Miniflare(convertV4MiniflareOptions({modules: true, scriptPath: ".tmp/index.js", compatibilityDate: "2026-11-03", d1Databases: ["DB"], resourcePersistencePath: ".wrangler/state/local-cos", bindings: {APP_ENV: "local-cos", DEFAULT_HOME_ID: "demo", COS_BUCKET: "", COS_REGION: "", CDN_BASE_URL: ""}}));
try {
  const db = await mf.getD1Database("DB");
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw Error("原持久数据库不存在");
  const sessions = {};
  for (const home of homes) {
    await db.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(home.id, "advanced", JSON.stringify(home), 1, 40 * 1024 ** 3).run();
    const token = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
    await db.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)").bind(createHash("sha256").update(token).digest("hex"), home.id, expiresAt).run();
    sessions[home.id === lightId ? "light" : "dark"] = {token, expiresAt, homeId: home.id};
  }
  const file = ".tmp/work-detail-qa-sessions.json";
  await writeFile(file, JSON.stringify(sessions), {mode: 0o600}); await chmod(file, 0o600);
  console.log({qaHomes: homes.length, works: homes.reduce((total, home) => total + home.works.length, 0), pagedPhotos: unique.length, existingRowsPreserved: true, mediaUploaded: false});
} finally {await mf.dispose();}
