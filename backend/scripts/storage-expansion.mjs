import { mkdir, writeFile } from "node:fs/promises";
import { createRuntime } from "../.tmp/node/runtime.mjs";
import { loadPortfolio } from "../.tmp/node/portfolio-store.mjs";
import { applyStorage } from "../.tmp/node/storage.mjs";
const args = process.argv.slice(2),
  option = (name) => args[args.indexOf(name) + 1];
if (
  !args.includes("--list") &&
  (!args.includes("--tenant") ||
    !args.includes("--request") ||
    !/^[a-zA-Z0-9_-]{1,80}$/.test(option("--tenant")) ||
    !/^[a-f0-9]{24}$/.test(option("--request")))
)
  throw new Error("需要 --list 或 --tenant 账号 --request 申请，可选 --apply");
const runtime = await createRuntime(),
  { DB } = runtime.env;
try {
  if (args.includes("--list"))
    console.log(
      JSON.stringify(
        (
          await DB.query(
            "SELECT r.*,h.profile->>'name' name FROM storage_expansion_requests r JOIN home_settings h ON h.tenant_id=r.tenant_id WHERE r.status='pending' ORDER BY r.created_at,r.id LIMIT 100",
          )
        ).results,
        null,
        2,
      ),
    );
  else {
    const tenantId = option("--tenant"),
      requestId = option("--request"),
      tenant = await loadPortfolio(DB, tenantId),
      request = await DB.prepare(
        "SELECT * FROM storage_expansion_requests WHERE tenant_id=? AND id=?",
      )
        .bind(tenantId, requestId)
        .first();
    if (!tenant || !request) throw new Error("账号或申请不存在");
    if (!args.includes("--apply"))
      console.log(
        JSON.stringify({ tenantId, request, preview: true }, null, 2),
      );
    else {
      await mkdir(".tmp/storage-expansion", { recursive: true, mode: 0o700 });
      await writeFile(
        `.tmp/storage-expansion/${requestId}-${Date.now()}-before.json`,
        JSON.stringify({ tenant, request }),
        { mode: 0o600 },
      );
      console.log(
        JSON.stringify(await applyStorage(runtime.env, tenantId, requestId)),
      );
    }
  }
} finally {
  await runtime.close();
}
