// 隔离的HTTP验收服务。使用真实业务Worker和D1 SQL，媒体传输保留在本机内存。
import http from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createHash, createHmac } from "node:crypto";
import {
  Miniflare,
  convertV4MiniflareOptions,
  Response as MFResponse,
} from "miniflare";
import { hashPassword } from "../src/password.ts";
const root = path.resolve(import.meta.dirname, "..");
const hash = (value) => createHash("sha256").update(value).digest("hex");

export async function startDesktopFixture({wechat = false, port = 0} = {}) {
  const files = new Map();
  let mf;
  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin || "";
    if (/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Authorization,Content-Type",
      );
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET,POST,PATCH,DELETE,OPTIONS",
      );
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }
    try {
      if (req.url === "/fixture.png") {
        res.setHeader("Content-Type", "image/png");
        res.end(
          await readFile(
            path.resolve(root, "../../onefolio-pc/reports/test-image.png"),
          ),
        );
        return;
      }
      if (req.url.startsWith("/yingji/published/")) {
        const file = files.get(req.url.split("?")[0]);
        if (!file) {
          res.writeHead(404).end();
          return;
        }
        res.setHeader("Content-Type", file.mime);
        res.end(file.bytes);
        return;
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 10 * 1024 ** 2) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      const bytes = Buffer.concat(chunks);
      if (req.url === "/__mock_upload" && req.method === "POST") {
        const form = await new Request(url + req.url, {
          method: "POST",
          headers: req.headers,
          body: bytes,
        }).formData();
        const policy = Buffer.from(
            String(form.get("policy")),
            "base64",
          ).toString("utf8"),
          p = JSON.parse(policy);
        const key = String(form.get("key")),
          file = form.get("file"),
          range = p.conditions.find(
            (item) => Array.isArray(item) && item[0] === "content-length-range",
          );
        const sk = createHmac("sha1", "local-only-not-a-cloud-key")
          .update(String(form.get("q-key-time")))
          .digest("hex");
        const signature = createHmac("sha1", sk)
          .update(createHash("sha1").update(policy).digest("hex"))
          .digest("hex");
        if (
          signature !== form.get("q-signature") ||
          Date.parse(p.expiration) < Date.now() ||
          !key.startsWith("yingji/staging/demo/") ||
          !(file instanceof File) ||
          file.size !== range[1] ||
          file.size !== range[2]
        ) {
          res.writeHead(403).end();
          return;
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        files.set("/" + key, {
          bytes: buffer,
          mime: String(form.get("Content-Type")),
          id: String(form.get("x-cos-meta-upload-id")),
          etag: createHash("md5").update(buffer).digest("hex"),
        });
        res.writeHead(204).end();
        return;
      }
      const response = await mf.dispatchFetch(url + req.url, {
        method: req.method,
        headers: req.headers,
        ...(!["GET", "HEAD"].includes(req.method) ? { body: bytes } : {}),
      });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      res
        .writeHead(500, { "Content-Type": "application/json" })
        .end(JSON.stringify({ error: { message: String(error) } }));
    }
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  mf = new Miniflare(
    convertV4MiniflareOptions({
      rootPath: root,
      modulesRoot: root,
      modules: true,
      scriptPath: path.join(root, ".tmp/index.js"),
      compatibilityDate: "2026-11-05",
      d1Databases: ["DB"],
      bindings: {
        APP_ENV: "local",
      ...(wechat ? {WECHAT_APP_ID: "wx-qa-desktop", WECHAT_APP_SECRET: "qa-desktop-provider-secret", WECHAT_CODE_ENV: "develop"} : {}),
        DEFAULT_HOME_ID: "demo",
        COS_BUCKET: "onefolio-local-1234567890",
        COS_REGION: "ap-shanghai",
        CDN_BASE_URL: url,
        COS_SECRET_ID: "local-only",
        COS_SECRET_KEY: "local-only-not-a-cloud-key",
        LOCAL_UPLOAD_URL: url + "/__mock_upload",
      },
      outboundService: async (req) => {
        if (wechat && new URL(req.url).hostname === "api.weixin.qq.com") {
        if (new URL(req.url).pathname.endsWith("stable_token")) return MFResponse.json({access_token: "qa-provider-token", expires_in: 7200});
        if (new URL(req.url).pathname.endsWith("getwxacodeunlimit")) return new MFResponse(await readFile(path.resolve(root, "../../onefolio-pc/reports/test-image.png")), {headers: {"content-type": "image/png"}});
        if (new URL(req.url).pathname.endsWith("jscode2session")) return MFResponse.json({openid: "qa-desktop-open-id"});
        throw new Error("Unexpected WeChat request");
      }
      const key = new URL(req.url).pathname;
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
        throw new Error("Unexpected media request");
      },
    }),
  );
  const db = await mf.getD1Database("DB");
  for (const file of (await readdir(path.join(root, "migrations")))
    .filter((file) => file.endsWith(".sql"))
    .sort())
    for (const statement of (
      await readFile(path.join(root, "migrations", file), "utf8")
    ).split(/;\n(?=CREATE|PRAGMA)/))
      if (statement.trim()) await db.prepare(statement.trim()).run();
  const token = "d".repeat(64);
  async function seed(state) {
    const picture = url + "/fixture.png";
    state = JSON.parse(
      JSON.stringify(state, (_key, value) =>
        typeof value === "string" && value.includes("preview-default-")
          ? picture
          : value,
      ),
    );
    const home = {
      id: "demo",
      name: state.profile.name,
      synopsis: state.profile.intro || "",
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
      categories: state.tables.opusClassify.map((row) => ({
        id: String(row.id),
        name: row.name,
        cover: "",
        collectionId: String(row.collectionId),
      })),
      works: state.tables.opus.map((row) => ({
        id: String(row.id),
        name: row.name,
        description: row.describe || "",
        cover: row.coverUrl,
        images: row.opusDetailsInfos.map((item) => item.url),
        categoryId: "1",
        categoryIds: ["1"],
        categoryNames: ["婚礼"],
        collectionId: String(row.collectionId),
        published: true,
        pinned: false,
        date: row.showCreateTime,
        detail: {
          layout: 0,
          showHeader: true,
          imageSavingAllowed: true,
          showCreatedAt: false,
          showViewCount: true,
          viewCount: 12,
          shareHomeVisible: true,
          media: row.opusDetailsInfos.map((item, index) => ({
            ...item,
            id: String(index),
            isCover: !!item.isCover,
          })),
        },
      })),
      services: state.tables.servicePackage.map((row) => ({
        id: String(row.id),
        name: row.name,
        amount: row.amount,
        deposit: row.deposit,
        description: row.serviceDetails || "",
        cover: row.servicePackagePics[0]?.url || "",
        images: row.servicePackagePics.map((item) => item.url),
        published: true,
      })),
      showWorkNames: true,
      workTitle: "作品展示",
      serviceTitle: "服务套餐",
    };
    await db.batch(
      [
        "feedback_uploads",
        "feedbacks",
        "storage_expansion_requests",
        "desktop_wechat_logins",
      "wechat_accounts",
      "desktop_records",
        "desktop_commits",
        "uploads",
        "sessions",
        "password_accounts",
        "tenants",
      ].map((table) => db.prepare("DELETE FROM " + table)),
    );
    await db
      .prepare(
        "INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?)",
      )
      .bind("demo", "advanced", JSON.stringify(home), 1, 40 * 1024 ** 3)
      .run();
    if (wechat) await db.prepare('INSERT INTO wechat_accounts VALUES(?,?,?)').bind('wx-qa-desktop','qa-desktop-open-id','demo').run();
    await db
      .prepare("INSERT INTO sessions VALUES(?,?,?)")
      .bind(hash(token), "demo", Math.floor(Date.now() / 1000) + 86400)
      .run();
    await db
      .prepare("INSERT INTO password_accounts VALUES(?,?,?,0)")
      .bind("18800001104", "demo", hashPassword("desktop-qa-password"))
      .run();
    const records = [];
    for (const [collection, rows] of Object.entries(state.tables))
      for (const row of rows)
        records.push({ collection, id: String(row.id), data: row });
    records.push(
      { collection: "$profile", id: "1", data: state.profile },
      { collection: "$settings", id: "1", data: state.settings },
    );
    for (const row of records)
      await db
        .prepare("INSERT INTO desktop_records VALUES(?,?,?,?)")
        .bind("demo", row.collection, row.id, JSON.stringify(row.data))
        .run();
    return state;
  }
  return {
    url,
    token,
    db,
    seed,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await mf.dispose();
    },
  };
}
