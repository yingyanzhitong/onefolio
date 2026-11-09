// 默认全本机；--real-cos 使用真实私有COS，D1仍在本机。
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { parseEnv } from "node:util";
import {
  Miniflare,
  convertV4MiniflareOptions,
  Response as MFResponse,
} from "miniflare";
const realCos = process.argv.includes("--real-cos"),
  cloud = realCos ? parseEnv(await readFile(".dev.vars", "utf8")) : {},
  files = new Map(),
  port = Number(process.env.ONEFOLIO_LOCAL_PORT || 8787),
  base = `http://127.0.0.1:${port}`,
  hash = (s) => createHash("sha256").update(s).digest("hex");
if (realCos && (!cloud.COS_SECRET_ID || !cloud.COS_SECRET_KEY ||
  !/^[a-z0-9-]+-\d+$/.test(cloud.COS_BUCKET || "") ||
  !/^ap-[a-z0-9-]+$/.test(cloud.COS_REGION || "")))
  throw new Error("请先在 backend/.dev.vars 配置测试桶及受限COS密钥");
const cosOrigin = realCos
  ? `https://${cloud.COS_BUCKET}.cos.${cloud.COS_REGION}.myqcloud.com`
  : "";
const accessFile = realCos ? ".owner-access.local-cos.json" : ".owner-access.local.json";
// 只为本次响应所属主页的发布区签发短时读取链接，签名不存入数据库。
function localMediaLink(_key, value, homeId) {
  if (!realCos || cloud.CDN_BASE_URL || typeof value !== "string" ||
    typeof homeId !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(homeId) ||
    !value.startsWith(cosOrigin + `/yingji/published/${homeId}/`)) return value;
  const url = new URL(value), keyTime = `${Math.floor(Date.now() / 1000) - 30};${Math.floor(Date.now() / 1000) + 3600}`;
  const signKey = createHmac("sha1", cloud.COS_SECRET_KEY).update(keyTime).digest("hex");
  const canonical = `get\n${url.pathname}\n\nhost=${encodeURIComponent(url.host)}\n`;
  const signature = createHmac("sha1", signKey)
    .update(`sha1\n${keyTime}\n${createHash("sha1").update(canonical).digest("hex")}\n`).digest("hex");
  url.search = new URLSearchParams({ "q-sign-algorithm": "sha1", "q-ak": cloud.COS_SECRET_ID,
    "q-sign-time": keyTime, "q-key-time": keyTime, "q-header-list": "host", "q-url-param-list": "", "q-signature": signature }).toString();
  return url.href;
}
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: ".tmp/index.js",
    compatibilityDate: "2026-11-03",
    d1Databases: ["DB"],
    ...(realCos ? { resourcePersistencePath: ".wrangler/state/local-cos" } : {}),
    bindings: {
      APP_ENV: realCos ? "local-cos" : "local",
      API_VERSION: JSON.parse(await readFile("package.json", "utf8")).version,
      DEFAULT_HOME_ID: "demo",
      COS_BUCKET: realCos ? cloud.COS_BUCKET : "yingji-local-1234567890",
      COS_REGION: realCos ? cloud.COS_REGION : "ap-shanghai",
      CDN_BASE_URL: realCos ? cloud.CDN_BASE_URL || cosOrigin : base,
      COS_SECRET_ID: realCos ? cloud.COS_SECRET_ID : "local-only",
      COS_SECRET_KEY: realCos ? cloud.COS_SECRET_KEY : "local-only-not-a-cloud-key",
      ...(!realCos ? { LOCAL_UPLOAD_URL: base + "/__mock_upload" } : {}),
    },
    ...(!realCos ? { outboundService: async (req) => {
      const u = new URL(req.url),
        key = u.pathname;
      if (req.method === "HEAD") {
        const f = files.get(key);
        return new MFResponse(null, {
          status: f ? 200 : 404,
          headers: f
            ? {
                "content-length": String(f.bytes.length),
                "content-type": f.mime,
                "x-cos-meta-upload-id": f.id,
                etag: '"' + f.etag + '"',
              }
            : {},
        });
      }
      if (req.method === "PUT") {
        const source = req.headers.get("x-cos-copy-source"),
          f = files.get(source?.slice(source.indexOf("/")));
        if (!f) return new MFResponse("<Error/>", { status: 404 });
        files.set(key, f);
        return new MFResponse("<CopyObjectResult/>");
      }
      if (req.method === "DELETE") {
        files.delete(key);
        return new MFResponse(null, { status: 204 });
      }
      return new MFResponse("Local mock only", { status: 400 });
    } } : {}),
  }),
);
const db = await mf.getD1Database("DB"),
  sql = await readFile("migrations/0001_initial.sql", "utf8");
if (!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='tenants'").first())
  for (const statement of sql.split(/;\n(?=CREATE|PRAGMA)/))
    if (statement.trim()) await db.prepare(statement.trim()).run();
for (const file of ["0002_visitors.sql", "0003_likes.sql", "0004_password_accounts.sql", "0005_examples.sql", "0006_desktop.sql", "0007_desktop_wechat_login.sql"])
  for (const statement of (await readFile(`migrations/${file}`, "utf8")).split(/;\n(?=CREATE)/))
    if (statement.trim()) await db.prepare(statement.trim()).run();
if (!(await db.prepare("PRAGMA table_info(uploads)").all()).results.some(row => row.name === "released_at"))
  for (const statement of (await readFile("migrations/0008_media_release.sql", "utf8")).split(/;\n(?=CREATE)/))
    if (statement.trim()) await db.prepare(statement.trim()).run();
if (!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='work_access'").first())
  await db.prepare(await readFile("migrations/0009_work_access.sql", "utf8")).run();
const home = {
  id: "demo",
  name: realCos ? "片刻留光COS联调" : "片刻留光本地联调",
  synopsis: realCos ? "本机API与数据库，文件直传腾讯COS。" : "本地模拟环境，重启清空数据，不产生云账单。",
  logo: "",
  covers: [],
  coverVideo: "",
  videoUrl: "",
  phone: "",
  wechat: "",
  qrCode: "",
  address: "",
  latitude: null,
  longitude: null,
  templateId: 2,
  categories: [],
  works: [],
  services: [],
  showWorkNames: true,
  workTitle: "作品展示",
  serviceTitle: "服务套餐",
};
await db
  .prepare(
    "INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
  )
  .bind("demo", "advanced", JSON.stringify(home), 1, 40 * 1024 ** 3)
  .run();
const code = randomBytes(32).toString("hex"),
  expiresAt = Math.floor(Date.now() / 1000) + 86400;
await db
  .prepare("INSERT INTO access_codes VALUES(?,?,?,NULL)")
  .bind(hash(code), "demo", expiresAt)
  .run();
await writeFile(
  accessFile,
  JSON.stringify(
    { code, expiresAt, homeId: "demo", environment: realCos ? "local-cos" : "local" },
    null,
    2,
  ),
  { mode: 0o600 },
);
const server = http.createServer(async (req, res) => {
  if (/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(req.headers.origin || '') || ['tauri://localhost', 'http://tauri.localhost'].includes(req.headers.origin)) {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {res.writeHead(204); res.end(); return;}

  try {
    // 仅本机对照环境：原版公开案例快照，不写D1，也不调用原站接口。
    if (req.method === "GET" && /^\/v1\/public\/homes\/reference-(?:[1-9]|10)$/.test(req.url)) {
      const homes = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
      res.writeHead(200, {"Content-Type": "application/json", "Cache-Control": "no-store"});
      res.end(JSON.stringify(homes[req.url.split("/").pop()]));
      return;
    }
    if (!realCos && req.method === "GET" && req.url.startsWith("/yingji/published/")) {
      const f = files.get(req.url.split("?")[0]);
      if (!f) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { "Content-Type": f.mime });
      res.end(f.bytes);
      return;
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 10 * 1024 ** 2) {
        res.writeHead(413);
        res.end("本地模拟单文件请小于10MB");
        return;
      }
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    if (!realCos && req.url === "/__mock_upload" && req.method === "POST") {
      const form = await new Request(base + req.url, {
        method: "POST",
        headers: req.headers,
        body: bytes,
      }).formData();
      const policy = Buffer.from(String(form.get("policy")), "base64").toString(
          "utf8",
        ),
        p = JSON.parse(policy),
        key = String(form.get("key")),
        file = form.get("file");
      const sk = createHmac("sha1", "local-only-not-a-cloud-key")
        .update(String(form.get("q-key-time")))
        .digest("hex");
      const signature = createHmac("sha1", sk)
        .update(createHash("sha1").update(policy).digest("hex"))
        .digest("hex");
      const range = p.conditions.find(
        (c) => Array.isArray(c) && c[0] === "content-length-range",
      );
      if (
        signature !== form.get("q-signature") ||
        Date.parse(p.expiration) < Date.now() ||
        !key.startsWith("yingji/staging/demo/") ||
        !(file instanceof File) ||
        file.size !== range[1] ||
        file.size !== range[2]
      ) {
        res.writeHead(403);
        res.end();
        return;
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      files.set("/" + key, {
        bytes: buffer,
        mime: String(form.get("Content-Type")),
        id: String(form.get("x-cos-meta-upload-id")),
        etag: createHash("md5").update(buffer).digest("hex"),
      });
      res.writeHead(204);
      res.end();
      return;
    }
    const response = await mf.dispatchFetch(base + req.url, {
      method: req.method,
      headers: req.headers,
      ...(!["GET", "HEAD"].includes(req.method) ? { body: bytes } : {}),
    });
    const data = await response.json();
    if (req.url === "/health") {
      data.media.storage = realCos ? "tencent-cos" : "local-memory";
      data.media.delivery = realCos ? cloud.CDN_BASE_URL ? "tencent-cdn" : "cos-signed" : "local-mock";
      data.media.localMock = !realCos;
    }
    if (data.capabilities) data.capabilities.localCos = realCos && !cloud.CDN_BASE_URL;
    let mediaHomeId = data.home?.id || req.url.match(/^\/v1\/public\/homes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1]
      || req.url.match(/^\/v1\/me\/work-access\/([a-zA-Z0-9_-]{1,80})\//)?.[1]
      || req.url.match(/^\/v1\/me\/likes\/([a-zA-Z0-9_-]{1,80})(?:[/?]|$)/)?.[1];
    const bearer = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!mediaHomeId && bearer) {
      const owner = await db.prepare("SELECT tenant_id FROM sessions WHERE token_hash=? AND expires_at>?")
        .bind(hash(bearer), Math.floor(Date.now() / 1000)).first();
      mediaHomeId = owner?.tenant_id;
    }
    const headers = Object.fromEntries(response.headers);
    delete headers["content-length"];
    res.writeHead(response.status, headers);
    res.end(JSON.stringify(data, (key, value) => localMediaLink(key, value, mediaHomeId)));
  } catch {
    res.writeHead(500);
    res.end("本地模拟服务异常");
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log(
    `${base} ${realCos ? "本机API＋真实COS（产生COS实际用量），数据库保存在backend/.wrangler/state/local-cos" : "本机API＋模拟COS，重启清空数据，媒体不出本机"}；口令见 backend/${accessFile}。`,
  ),
);
process.on("SIGINT", async () => {
  server.close();
  await mf.dispose();
  process.exit(0);
});
