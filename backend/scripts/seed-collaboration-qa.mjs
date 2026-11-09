import {readFile, writeFile, chmod} from "node:fs/promises";
import {createHash, randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {Miniflare, convertV4MiniflareOptions} from "miniflare";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0) throw new Error("请先停止8787服务，避免并发打开持久数据库");
const sessions = {
  password: JSON.parse(await readFile(".tmp/account-qa-session.json", "utf8")),
  noPassword: JSON.parse(await readFile(".tmp/profile-qa-session.json", "utf8")),
};
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const mf = new Miniflare(convertV4MiniflareOptions({modules: true, scriptPath: ".tmp/index.js", compatibilityDate: "2026-11-03", d1Databases: ["DB"], resourcePersistencePath: ".wrangler/state/local-cos", bindings: {APP_ENV: "local-cos", DEFAULT_HOME_ID: "demo", COS_BUCKET: "", COS_REGION: "", CDN_BASE_URL: ""}}));
try {
  const db = await mf.getD1Database("DB");
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("现有联调数据库缺失");
  for (const [mode, plan, memberStatus] of [["basic", "basic", 1], ["expired", "advanced", 5]]) {
    const id = `qa-collaboration-${mode}-20261105`;
    const home = {...references["reference-3"], id, memberStatus, name: mode === "basic" ? "多人管理基础版验收" : "多人管理到期验收"};
    await db.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(id, plan, JSON.stringify(home), 1, 40 * 1024 ** 3).run();
    const token = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
    await db.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)").bind(createHash("sha256").update(token).digest("hex"), id, expiresAt).run();
    sessions[mode] = {token, expiresAt, homeId: id};
  }
  const file = ".tmp/collaboration-qa-sessions.json";
  await writeFile(file, JSON.stringify(sessions, null, 2) + "\n", {mode: 0o600}); await chmod(file, 0o600);
  console.log({testStates: Object.keys(sessions), credentialsFile: file, createdQaTenants: 2, existingRowsPreserved: true, newCosUpload: false});
} finally {await mf.dispose();}
