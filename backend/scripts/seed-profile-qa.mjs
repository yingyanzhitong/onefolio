// 独立的本机验收账号，避免编辑demo工作室的现有内容。运行前停止8787本机服务。
import {readFile, writeFile, chmod} from "node:fs/promises";
import {randomBytes, createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {localContext,seedNewHome} from "./local-context.mjs";

const listening = spawnSync("lsof", ["-nP", "-iTCP:8787", "-sTCP:LISTEN"], {encoding: "utf8"});
if (listening.status === 0) throw new Error("请先停止本机8787服务，避免同时打开持久数据库");
const homeId = "qa-profile-20261104";
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const home = {...references["reference-3"], id: homeId, name: "片刻留光验证工作室"};
const context=await localContext();
try {
  const {db,state}=context;
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("未找到现有demo数据库，停止创建测试账号");
  await seedNewHome(db,homeId,home,"advanced",40 * 1024 ** 3);
  const code = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
  await state.put("access-code",createHash("sha256").update(code).digest("hex"),{tenant_id:homeId,auth_version:1,expires_at:expiresAt},expiresAt-Math.floor(Date.now()/1000));
  const file = ".tmp/profile-qa-owner.json";
  await writeFile(file, JSON.stringify({code, homeId, expiresAt, environment: "local-cos-qa"}, null, 2) + "\n", {mode: 0o600});
  await chmod(file, 0o600);
  console.log(JSON.stringify({homeId, credentialFile: file, originalDemoPreserved: true, seedMedia: "public-reference-fixture"}));
} finally {await context.dispose();}
