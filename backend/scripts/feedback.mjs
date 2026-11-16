import { createRuntime } from "../.tmp/node/runtime.mjs";
const args = process.argv.slice(2),
  id = args[1];
if (
  !(args.length === 1 && args[0] === "--list") &&
  !(args.length === 2 && args[0] === "--id" && /^[a-f0-9]{24}$/.test(id))
)
  throw new Error("用法 node scripts/feedback.mjs --list 或 --id <反馈编号>");
const runtime = await createRuntime();
try {
  const query =
    args[0] === "--list"
      ? "SELECT id,tenant_id,content,status,account_snapshot,created_at,jsonb_array_length(images) image_count FROM feedbacks ORDER BY created_at DESC,id DESC LIMIT 20"
      : "SELECT * FROM feedbacks WHERE id=$1";
  console.log(
    JSON.stringify(
      (await runtime.env.DB.query(query, args[0] === "--list" ? [] : [id]))
        .results,
      null,
      2,
    ),
  );
} finally {
  await runtime.close();
}
