import { nativeContext } from "../test/native-context.mjs";
import { seedHome } from "../test/native-model.mjs";
export async function localContext(options = {}) {
  if (!process.env.PG_TEST_CONFIG)
    throw new Error("请通过PG_TEST_CONFIG指定隔离验收平台连接文件");
  return nativeContext({
    ...options,
    seed: false,
    schemaName: "local_dev",
    persistent: true,
  });
}
export async function seedNewHome(
  db,
  id,
  home,
  plan = "advanced",
  quota = 40 * 1024 ** 3,
  published = 1,
) {
  if (await db.prepare("SELECT id FROM tenants WHERE id=?").bind(id).first())
    return;
  await seedHome(db, id, home, { plan, quota_bytes: quota, published });
}
