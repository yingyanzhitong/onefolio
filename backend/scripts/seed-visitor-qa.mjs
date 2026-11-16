import {readFile, writeFile, chmod} from "node:fs/promises";
import {createHash, randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {localContext,seedNewHome} from "./local-context.mjs";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0)
  throw new Error("请先停止本机8787服务，避免并发打开持久数据库");
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const context=await localContext();
try {
  const {db,state}=context;
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("原持久数据库不存在");
  const sessions = {};
  for (const suffix of ["owner", "other"]) {
    const id = `qa-visitor-${suffix}-20261104`;
    const home = {...references["reference-2"], id};
    await seedNewHome(db,id,home,"advanced",40 * 1024 ** 3);
    const token = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now()/1000)+86400;
    await db.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)")
      .bind(createHash("sha256").update(token).digest("hex"),id,expiresAt).run();
    sessions[suffix] = {homeId:id,token,expiresAt};
  }
  const file=".tmp/visitor-qa-sessions.json";
  await writeFile(file,JSON.stringify(sessions,null,2)+"\n",{mode:0o600});await chmod(file,0o600);
  console.log({tenants:Object.values(sessions).map(item=>item.homeId),existingRowsPreserved:true,sessionFile:file});
} finally {await context.dispose();}
