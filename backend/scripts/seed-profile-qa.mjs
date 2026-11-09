// 独立的本机验收账号，避免编辑demo工作室的现有内容。运行前停止8787本机服务。
import {readFile, writeFile, chmod} from "node:fs/promises";
import {randomBytes, createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {Miniflare, convertV4MiniflareOptions} from "miniflare";

const listening = spawnSync("lsof", ["-nP", "-iTCP:8787", "-sTCP:LISTEN"], {encoding: "utf8"});
if (listening.status === 0) throw new Error("请先停止本机8787服务，避免同时打开持久数据库");
const homeId = "qa-profile-20261104";
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const home = {...references["reference-3"], id: homeId, name: "片刻留光验证工作室"};
const mf = new Miniflare(convertV4MiniflareOptions({
  modules: true, scriptPath: ".tmp/index.js", compatibilityDate: "2026-11-03",
  d1Databases: ["DB"], resourcePersistencePath: ".wrangler/state/local-cos",
  bindings: {APP_ENV: "local-cos", DEFAULT_HOME_ID: "demo", COS_BUCKET: "", COS_REGION: "", CDN_BASE_URL: ""},
}));
try {
  const db = await mf.getD1Database("DB");
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("未找到现有demo数据库，停止创建测试账号");
  await db.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING")
    .bind(homeId, "advanced", JSON.stringify(home), 1, 40 * 1024 ** 3).run();
  const code = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
  await db.prepare("INSERT INTO access_codes(code_hash,tenant_id,expires_at) VALUES(?,?,?)")
    .bind(createHash("sha256").update(code).digest("hex"), homeId, expiresAt).run();
  const file = ".tmp/profile-qa-owner.json";
  await writeFile(file, JSON.stringify({code, homeId, expiresAt, environment: "local-cos-qa"}, null, 2) + "\n", {mode: 0o600});
  await chmod(file, 0o600);
  console.log(JSON.stringify({homeId, credentialFile: file, originalDemoPreserved: true, seedMedia: "public-reference-fixture"}));
} finally {await mf.dispose();}
