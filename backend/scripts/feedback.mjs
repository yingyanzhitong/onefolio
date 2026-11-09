import {readFile} from "node:fs/promises";
import {HttpDatabase} from "../.tmp/node/d1-http.mjs";

const args = process.argv.slice(2), id = args[args.indexOf("--id") + 1];
if (!(args.length === 1 && args[0] === "--list") && !(args.length === 2 && args[0] === "--id" && /^[a-f0-9]{24}$/.test(id)))
  throw new Error("用法：在backend目录执行 node scripts/feedback.mjs --list 或 --id <反馈编号>");
const {D1_GATEWAY_TOKEN} = JSON.parse(await readFile(".gateway-secrets", "utf8"));
const db = new HttpDatabase("https://onefolio-db.xyyamsz.cn/query", D1_GATEWAY_TOKEN);
if (args[0] === "--list") {
  const rows = await db.prepare("SELECT id,tenant_id,content,account_json,created_at,json_array_length(image_ids_json) AS image_count FROM feedbacks ORDER BY created_at DESC,id DESC LIMIT 20").all();
  console.log(JSON.stringify(rows.results.map(row => ({id: row.id, accountId: row.tenant_id, account: JSON.parse(row.account_json),
    content: row.content, imageCount: row.image_count, createdAt: row.created_at})), null, 2));
} else {
  const row = await db.prepare("SELECT * FROM feedbacks WHERE id=?").bind(id).first();
  if (!row) throw new Error("反馈不存在");
  const images = await db.prepare("SELECT id,mime,object_key,status,expires_at,deleted_at FROM feedback_uploads WHERE tenant_id=? AND id IN (SELECT value FROM json_each(?))").bind(row.tenant_id, row.image_ids_json).all();
  console.log(JSON.stringify({id: row.id, accountId: row.tenant_id, account: JSON.parse(row.account_json), content: row.content,
    images: images.results.map(image => ({id: image.id, mime: image.mime, expiresAt: image.expires_at,
      expired: image.expires_at <= Date.now() / 1000, deleted: image.deleted_at !== null,
      ...(image.expires_at > Date.now() / 1000 && image.deleted_at === null ? {objectKey: image.object_key} : {})})), diagnostics: JSON.parse(row.diagnostics_json), server: JSON.parse(row.server_json), createdAt: row.created_at}, null, 2));
}
