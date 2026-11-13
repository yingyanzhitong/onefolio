// 隔离HTTP验收服务使用真实PostgreSQL、Redis和原生业务入口。
import http from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createHash, createHmac } from "node:crypto";
import {nativeContext} from "./native-context.mjs";
import {seedHome,seedDesktop} from "./native-model.mjs";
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
        "Authorization,Content-Type,X-Selection-Access",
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
      if (req.url.split("?")[0] === "/fixture.png") {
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
  const context=await nativeContext({seed:false,configured:true,poolMax:6,connectionTimeoutMillis:20000,transport:async(url,init)=>{
    const req=new Request(url,init);
        if (wechat && new URL(req.url).hostname === "api.weixin.qq.com") {
        if (new URL(req.url).pathname.endsWith("stable_token")) return Response.json({access_token: "qa-provider-token", expires_in: 7200});
        if (["getwxacodeunlimit", "getwxacode"].some(name => new URL(req.url).pathname.endsWith(name))) return new Response(await readFile(path.resolve(root, "../../onefolio-pc/reports/test-image.png")), {headers: {"content-type": "image/png"}});
        if (new URL(req.url).pathname.endsWith("jscode2session")) return Response.json({openid: "qa-desktop-open-id"});
        if (new URL(req.url).pathname.endsWith("generate_urllink")) return Response.json({url_link: "https://wxaurl.cn/selection-fixture"});
        throw new Error("Unexpected WeChat request");
      }
      const key = new URL(req.url).pathname;
        if (req.method === "HEAD") {
          const f = files.get(key);
          return new Response(null, {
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
          if (!f) return new Response("<Error/>", { status: 404 });
          files.set(key, f);
          return new Response("<CopyObjectResult/>");
        }
        if (req.method === "DELETE") {
          files.delete(key);
          return new Response(null, { status: 204 });
        }
        throw new Error("Unexpected media request");
  }});
  mf=context.runtime;const {db}=context;context.env.WECHAT_FETCH=context.env.COS_FETCH;
  Object.assign(context.env,{APP_ENV:'local',COS_BUCKET:'onefolio-local-1234567890',CDN_BASE_URL:url,LOCAL_UPLOAD_URL:url+'/__mock_upload',COS_SECRET_ID:'local-only',COS_SECRET_KEY:'local-only-not-a-cloud-key',...(wechat?{WECHAT_APP_ID:'wx-qa-desktop',WECHAT_APP_SECRET:'qa-desktop-provider-secret',WECHAT_CODE_ENV:'develop'}:{})});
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
    await context.owner.query("TRUNCATE tenants CASCADE");
    await seedHome(db,'demo',home,{plan:'advanced',published:1,quota_bytes:40*1024**3});
    if(wechat)await db.query("UPDATE tenants SET wechat_app_id='wx-qa-desktop',wechat_open_id='qa-desktop-open-id' WHERE id='demo'");
    await db.query("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES($1,'demo',$2)",[hash(token),Math.floor(Date.now()/1000)+86400]);
    await db.query("UPDATE tenants SET phone='18800001104',password_hash=$1 WHERE id='demo'",[hashPassword('desktop-qa-password')]);
    const records = [];
    for (const [collection, rows] of Object.entries(state.tables))
      for (const row of rows)
        records.push({ collection, id: String(row.id), data: row });
    records.push(
      { collection: "$profile", id: "1", data: state.profile },
      { collection: "$settings", id: "1", data: state.settings },
    );
    for(const row of records) {
      if(['opus','servicePackage'].includes(row.collection))continue;
      await seedDesktop(db,'demo',row.collection,row.id,row.data);
    }
    return state;
  }
  return {
    url,
    token,
    db,
    env:context.env,
    state:context.state,
    logs:context.logs,
    seed,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await mf.dispose();
    },
  };
}
