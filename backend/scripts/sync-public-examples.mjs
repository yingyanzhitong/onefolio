import {mkdir, readFile, writeFile} from "node:fs/promises";
import {HttpDatabase} from "../.tmp/node/d1-http.mjs";

const snapshot = JSON.parse(await readFile(".tmp/example-references.json", "utf8"));
if (snapshot.failures.length || snapshot.entries.some(item => !snapshot.profiles[item.userId])) throw Error("公开案例快照不完整");
const {D1_GATEWAY_TOKEN} = JSON.parse(await readFile(".gateway-secrets", "utf8"));
const db = new HttpDatabase("https://onefolio-db.xyyamsz.cn/query", D1_GATEWAY_TOKEN);
const statements = [];
for (const item of snapshot.types) statements.push(db.prepare("INSERT INTO example_categories(id,name,position) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,position=excluded.position").bind(String(item.id), item.name, item.orderNumber));
for (const {home} of Object.values(snapshot.profiles)) {
  if (!/^example-\d+$/.test(home.id)) throw Error("拒绝写入非公开案例命名空间");
  const existing = await db.prepare("SELECT published,quota_bytes FROM tenants WHERE id=?").bind(home.id).first();
  if (existing && (existing.published || existing.quota_bytes !== 1)) continue;
  if (existing) statements.push(db.prepare("UPDATE tenants SET home_json=? WHERE id=? AND published=0 AND quota_bytes=1").bind(JSON.stringify({...home, works: []}), home.id));
  // 完整作品详情可能超过网关单次请求上限，逐条追加，最后才公开。
  statements.push(db.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,'basic',?,0,1) ON CONFLICT(id) DO NOTHING").bind(home.id, JSON.stringify({...home, works: []})));
  for (const work of home.works) statements.push(db.prepare("UPDATE tenants SET home_json=json_insert(home_json,'$.works[#]',json(?)) WHERE id=? AND published=0 AND quota_bytes=1").bind(JSON.stringify(work), home.id));
  statements.push(db.prepare("UPDATE tenants SET published=1 WHERE id=? AND published=0 AND quota_bytes=1").bind(home.id));
}
for (const [position, item] of snapshot.entries.entries()) statements.push(db.prepare("INSERT INTO example_entries(id,category_id,home_id,image_url,home_name,synopsis,position) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category_id=excluded.category_id,home_id=excluded.home_id,image_url=excluded.image_url,home_name=excluded.home_name,synopsis=excluded.synopsis,position=excluded.position").bind(String(item.id), String(item.caseTypeId), `example-${item.userId}`, item.logoUrl, item.homeName, item.synopsis || "", position));
let batch = [], bytes = 0;
for (const statement of statements) {
  const size = Buffer.byteLength(JSON.stringify({sql: statement.sql, params: statement.params}));
  if (size > 240000) throw Error("单条公开案例超过网关限制");
  if (batch.length && (batch.length === 40 || bytes + size > 240000)) {await db.batch(batch); batch = []; bytes = 0;}
  batch.push(statement); bytes += size;
}
if (batch.length) await db.batch(batch);
const result = {checkedAt: new Date().toISOString(), source: "图秀已提取公开案例快照", categories: snapshot.types.length, entries: snapshot.entries.length, homes: Object.keys(snapshot.profiles).length, existingTenantDataOverwritten: false, credentialsCreated: 0, mediaCopiedToCos: false, database: "online-cloudflare-d1"};
await mkdir("../evidence/priority-flow/2026-11-05", {recursive: true});
await writeFile("../evidence/priority-flow/2026-11-05/public-examples-sync.json", JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
