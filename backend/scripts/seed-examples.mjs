import { readFile, writeFile } from "node:fs/promises";
import net from "node:net";
import {localContext,seedNewHome} from "./local-context.mjs";
const running = await new Promise(resolve => {
  const socket = net.connect(8787, "127.0.0.1");
  socket.once("connect", () => {
    socket.destroy();
    resolve(true);
  });
  socket.once("error", () => resolve(false));
});
if (running) throw Error("请先停止8787本机服务，避免持久库并发打开");
const snapshot = JSON.parse(await readFile(".tmp/example-references.json"));
if (snapshot.failures.length || snapshot.entries.some(item => !snapshot.profiles[item.userId])) throw Error("案例快照仍有失败，保留数据后修复再导入");
const context=await localContext();
try {
  const {db,state}=context;
  const statements = [];
  for (const item of snapshot.types) statements.push(db.prepare("INSERT INTO example_categories(id,name,position) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,position=excluded.position").bind(String(item.id), item.name, item.orderNumber));
  for (const {
    home
  } of Object.values(snapshot.profiles)) {
    // 公开参考主页没有登录凭据和自有媒体额度，1字节仅满足tenants表正数约束。
    await seedNewHome(db,home.id,home,"basic",1);
  }
  for (const [position, item] of snapshot.entries.entries()) statements.push(db.prepare("INSERT INTO example_entries(id,category_id,home_id,image_url,home_name,synopsis,position) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category_id=excluded.category_id,home_id=excluded.home_id,image_url=excluded.image_url,home_name=excluded.home_name,synopsis=excluded.synopsis,position=excluded.position").bind(String(item.id), String(item.caseTypeId), `example-${item.userId}`, item.logoUrl, item.homeName, item.synopsis || "", position));
  await db.batch(statements);
  const result = {
    checkedAt: new Date().toISOString(),
    categories: snapshot.types.length,
    entries: snapshot.entries.length,
    homes: Object.keys(snapshot.profiles).length,
    existingTenantsOverwritten: false,
    loginCredentialsCreated: 0,
    newCosUploads: 0,
    database: "local-postgresql",
    publicSnapshotOnly: true
  };
  await writeFile("../evidence/visual-reference/2026-11-05/examples-seed.json", JSON.stringify(result, null, 2) + "\n");
  console.log(result);
} finally {
  await context.dispose();
}
