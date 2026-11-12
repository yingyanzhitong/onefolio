import {readFile, writeFile, chmod} from "node:fs/promises";
import {createHash, randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {localContext,seedNewHome} from "./local-context.mjs";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0) throw Error("请先停止8787服务，避免并发打开持久库");
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const id = "qa-watermark-20261105";
const home = {...references["reference-3"], id, name: "作品水印联调", memberStatus: 2, logo: "", covers: [], shareCover: "", videoUrl: "", coverVideo: "", phone: "", wechat: "", qrCode: "", works: [], categories: [], services: [], brandIntroduction: {cover: "", title: "", subtitle: ""}};
const context=await localContext();
try {
  const {db,state}=context;
  await seedNewHome(db,id,home,"advanced",40 * 1024 ** 3);
  const token = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
  await db.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)").bind(createHash("sha256").update(token).digest("hex"), id, expiresAt).run();
  const file = ".tmp/watermark-qa-session.json";
  await writeFile(file, JSON.stringify({token, expiresAt, homeId: id}, null, 2) + "\n", {mode: 0o600}); await chmod(file, 0o600);
  console.log({qaHomeId: id, existingHomePreserved: true, originalBusinessWrites: false});
} finally {await context.dispose();}
