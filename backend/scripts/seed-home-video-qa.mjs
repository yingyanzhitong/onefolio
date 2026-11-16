import {readFile, writeFile, chmod} from "node:fs/promises";
import {createHash, randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {localContext,seedNewHome} from "./local-context.mjs";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0) throw new Error("请先停止8787服务，避免并发打开持久数据库");
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const id = "qa-home-video-20261104";
const home = {...references["reference-2"], id, memberStatus: 2, videoUrl: "", coverVideo: "", videoPoster: ""};
const context=await localContext();
try {
  const {db,state}=context;
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("原持久数据库不存在");
  await seedNewHome(db,id,home,"advanced",40*1024**3);
  const token = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now()/1000)+86400;
  await db.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)").bind(createHash("sha256").update(token).digest("hex"),id,expiresAt).run();
  const file = ".tmp/home-video-qa-session.json";
  await writeFile(file,JSON.stringify({homeId:id,token,expiresAt},null,2)+"\n",{mode:0o600}); await chmod(file,0o600);
  console.log({homeId:id,existingRowsPreserved:true,sessionFile:file});
} finally {await context.dispose();}
