import {readFile, mkdir, writeFile} from "node:fs/promises";
import {HttpDatabase} from "../.tmp/node/d1-http.mjs";
import {applyStorage} from "../.tmp/node/storage.mjs";

const args = process.argv.slice(2);
const option = name => args[args.indexOf(name) + 1];
if (args.includes("--list") && !args.includes("--apply")) {
  const {D1_GATEWAY_TOKEN} = JSON.parse(await readFile(".gateway-secrets", "utf8"));
  const DB = new HttpDatabase("https://onefolio-db.xyyamsz.cn/query", D1_GATEWAY_TOKEN);
  const rows = await DB.prepare("SELECT r.id,r.tenant_id,json_extract(t.home_json,'$.name') AS name,r.additional_gib,r.created_at FROM storage_expansion_requests r JOIN tenants t ON t.id=r.tenant_id WHERE r.status='pending' ORDER BY r.created_at,r.id LIMIT 100").all();
  console.log(JSON.stringify({pending: rows.results}, null, 2));
  process.exit(0);
}
if (!args.includes("--tenant") || !args.includes("--request") || !/^[a-zA-Z0-9_-]{1,80}$/.test(option("--tenant")) || !/^[a-f0-9]{24}$/.test(option("--request")))
  throw Error("用法：node scripts/storage-expansion.mjs --tenant <账号ID> --request <申请ID> [--apply]；默认只预览；--list 查看待处理申请");
const {D1_GATEWAY_TOKEN} = JSON.parse(await readFile(".gateway-secrets", "utf8"));
const DB = new HttpDatabase("https://onefolio-db.xyyamsz.cn/query", D1_GATEWAY_TOKEN);
const tenantId = option("--tenant"), requestId = option("--request");
const tenant = await DB.prepare("SELECT * FROM tenants WHERE id=?").bind(tenantId).first();
const request = await DB.prepare("SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND id=?").bind(tenantId, requestId).first();
if (!tenant || !request) throw Error("账号或申请不存在");
const summary = {name: JSON.parse(tenant.home_json).name, requestId, status: request.status, additionalGiB: request.additional_gib, currentGiB: tenant.quota_bytes / 1024 ** 3};
if (!args.includes("--apply")) console.log(JSON.stringify({...summary, preview: true}, null, 2));
else {
  await mkdir(".tmp/storage-expansion", {recursive: true, mode: 0o700});
  await writeFile(`.tmp/storage-expansion/${requestId}-${Date.now()}-before.json`, JSON.stringify({tenant, request}), {mode: 0o600});
  const result = await applyStorage({DB}, tenantId, requestId);
  console.log(JSON.stringify({...summary, result}, null, 2));
}
