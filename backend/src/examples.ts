import {requireValue, type Env} from "./types";
import type {ExampleCategory, ExampleEntry} from "../../src/types/example";

export async function exampleCategories(env: Env) {
  const rows = await env.DB.prepare("SELECT id,name FROM example_categories ORDER BY position,id").all<ExampleCategory>();
  return rows.results;
}
export async function examplePage(env: Env, url: URL) {
  const category = url.searchParams.get("category") || "", rawPage = url.searchParams.get("page") || "1";
  const page = Number(rawPage);
  requireValue(/^\d+$/.test(rawPage) && Number.isSafeInteger(page) && page > 0 && page <= 1_000_000, "页码无效");
  requireValue(category.length <= 80, "分类无效");
  const where = " FROM example_entries e JOIN tenants t ON t.id=e.home_id JOIN home_settings h ON h.tenant_id=t.id WHERE h.published=1 AND t.status='active' AND (?='' OR e.category_id=?)";
  const count = await env.DB.prepare("SELECT COUNT(*) AS total" + where).bind(category, category).first<{total: number}>();
  const rows = await env.DB.prepare(`SELECT e.id,e.category_id AS "categoryId",e.home_id AS "homeId",e.image_url AS "imageUrl",e.home_name AS "homeName",e.synopsis` + where + " ORDER BY e.position,e.id LIMIT 10 OFFSET ?")
    .bind(category, category, (page - 1) * 10).all<ExampleEntry>();
  return {items: rows.results, total: count!.total, page};
}
