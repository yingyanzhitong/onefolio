import {readFile, writeFile, chmod} from "node:fs/promises";
import {randomBytes, createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {localContext,seedNewHome} from "./local-context.mjs";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0)
  throw new Error("请先停止8787服务，避免同时打开持久数据库");
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const context=await localContext();
try {
  const {db,state}=context;
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("原持久数据库不存在");
  const credentials = {};
  for (const plan of ["advanced", "basic"]) {
    const id = `qa-services-${plan}-20261104`;
    const home = {...references["reference-2"], id, name: "套餐验收工作室", logo: "", covers: [], works: [], categories: [], services: [],
      shareCover: "", coverVideo: "", videoUrl: "", brandIntroduction: undefined,
      menus: [{id: "home", kind: "home", name: "首页", enabled: true, fixed: true}, {id: "works", kind: "works", name: "作品", enabled: true, fixed: true},
        {id: "services", kind: "services", name: "套餐", enabled: true}, {id: "about", kind: "about", name: "关于", enabled: true}]};
    await seedNewHome(db,id,home,plan,40 * 1024 ** 3);
    const code = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
    await state.put("access-code",createHash("sha256").update(code).digest("hex"),{tenant_id:id,auth_version:1,expires_at:expiresAt},expiresAt-Math.floor(Date.now()/1000));
    credentials[plan] = {code, expiresAt, homeId: id};
  }
  const file = ".tmp/services-qa-access.json";
  await writeFile(file, JSON.stringify(credentials, null, 2) + "\n", {mode: 0o600}); await chmod(file, 0o600);
  console.log({tenants: Object.values(credentials).map(item => item.homeId), credentialFile: file, existingRowsPreserved: true});
} finally {await context.dispose();}
