import { randomBytes, createHash } from "node:crypto";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {APP_NAME} from "../../src/config/brand.ts";
const remote = process.argv.includes("--remote"),
  tenant = "demo",
  code = randomBytes(32).toString("hex"),
  hash = createHash("sha256").update(code).digest("hex");
const home = {
  id: tenant,
  name: `${APP_NAME}联调工作室`,
  synopsis: "Cloudflare API 已连接，媒体使用腾讯 COS＋CDN。",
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
const quote = (s) => "'" + s.replaceAll("'", "''") + "'",
  expiresAt = Math.floor(Date.now() / 1000) + 3600;
const sql = `INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES('demo','advanced',${quote(JSON.stringify(home))},1,42949672960) ON CONFLICT(id) DO NOTHING;\nINSERT INTO access_codes(code_hash,tenant_id,expires_at) VALUES(${quote(hash)},'demo',${expiresAt});`;
const temp = await mkdtemp(path.join(tmpdir(), "yingji-seed-"));
try {
  const file = path.join(temp, "seed.sql");
  await writeFile(file, sql, { mode: 0o600 });
  const result = spawnSync(
    "python3",
    [
      "scripts/cf.py",
      "d1",
      "execute",
      "yingji-db",
      remote ? "--remote" : "--local",
      "--file",
      file,
      "--yes",
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) process.exitCode = result.status || 1;
  else {
    await writeFile(
      ".owner-access.json",
      JSON.stringify(
        {
          code,
          expiresAt,
          homeId: tenant,
          environment: remote ? "remote" : "local",
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    console.log(
      "测试账号已就绪。一次性口令保存在 backend/.owner-access.json（1小时有效，使用一次后失效）。",
    );
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
