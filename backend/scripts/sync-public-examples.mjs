import { readFile } from "node:fs/promises";
import { createRuntime } from "../.tmp/node/runtime.mjs";
import {
  loadPortfolio,
  writePortfolio,
} from "../.tmp/node/portfolio-store.mjs";
import { encodeHome } from "../.tmp/node/domain-codec.mjs";
const snapshot = JSON.parse(
  await readFile(".tmp/example-references.json", "utf8"),
);
if (
  snapshot.failures.length ||
  snapshot.entries.some((item) => !snapshot.profiles[item.userId])
)
  throw new Error("公开案例快照不完整");
const runtime = await createRuntime(),
  { DB } = runtime.env;
try {
  await DB.transaction(async (db) => {
    for (const item of snapshot.types)
      await db
        .prepare(
          "INSERT INTO example_categories(id,name,position) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,position=excluded.position",
        )
        .bind(String(item.id), item.name, item.orderNumber)
        .run();
    for (const { home } of Object.values(snapshot.profiles)) {
      if (!/^example-\d+$/.test(home.id))
        throw new Error("拒绝写入其他命名空间");
      const existing = await loadPortfolio(db, home.id);
      if (existing && (existing.published || existing.quota_bytes !== 1))
        continue;
      if (existing) await writePortfolio(db, existing, home, 1);
      else {
        await db.query(
          "INSERT INTO tenants(id,plan,quota_bytes,member_status) VALUES($1,'basic',1,$2)",
          [home.id, home.memberStatus ?? 0],
        );
        const empty = { ...home, works: [], services: [] },
          parts = encodeHome(empty, 0);
        await db.query(
          "INSERT INTO home_settings(tenant_id,profile,appearance,categories,navigation,hero_media) VALUES($1,$2,$3,$4,$5,$6)",
          [
            home.id,
            JSON.stringify(parts.settings.profile),
            JSON.stringify(parts.settings.appearance),
            JSON.stringify(parts.settings.categories),
            JSON.stringify(parts.settings.navigation),
            JSON.stringify(parts.settings.hero_media),
          ],
        );
        const tenant = await loadPortfolio(db, home.id);
        await writePortfolio(db, tenant, home, 1);
      }
    }
    for (const [position, item] of snapshot.entries.entries())
      await db
        .prepare(
          "INSERT INTO example_entries(id,category_id,home_id,image_url,home_name,synopsis,position) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category_id=excluded.category_id,home_id=excluded.home_id,image_url=excluded.image_url,home_name=excluded.home_name,synopsis=excluded.synopsis,position=excluded.position",
        )
        .bind(
          String(item.id),
          String(item.caseTypeId),
          `example-${item.userId}`,
          item.logoUrl,
          item.homeName,
          item.synopsis || "",
          position,
        )
        .run();
  });
  console.log(
    JSON.stringify({
      database: "postgresql",
      categories: snapshot.types.length,
      entries: snapshot.entries.length,
    }),
  );
} finally {
  await runtime.close();
}
