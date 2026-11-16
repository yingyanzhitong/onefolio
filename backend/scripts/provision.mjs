import { randomBytes, createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { createRuntime } from "../.tmp/node/runtime.mjs";
const args = process.argv.slice(2),
  tenantId = args[0];
if (args.length !== 1 || !/^[a-zA-Z0-9_-]{1,80}$/.test(tenantId))
  throw new Error("用法 node scripts/provision.mjs <已有账号ID>");
const runtime = await createRuntime();
try {
  const account = await runtime.env.DB.prepare(
    "SELECT id,auth_version FROM tenants WHERE id=? AND status='active'",
  )
    .bind(tenantId)
    .first();
  if (!account) throw new Error("账号不存在或已停用");
  const code = randomBytes(32).toString("hex"),
    expiresAt = Math.floor(Date.now() / 1000) + 3600;
  await runtime.env.STATE.put(
    "access-code",
    createHash("sha256").update(code).digest("hex"),
    {
      tenant_id: tenantId,
      auth_version: account.auth_version,
      expires_at: expiresAt,
    },
    3600,
  );
  await writeFile(
    ".owner-access.json",
    JSON.stringify({ code, homeId: tenantId, expiresAt }),
    { mode: 0o600 },
  );
  console.log("一次性登录口令已写入 .owner-access.json，有效期一小时");
} finally {
  await runtime.close();
}
