import {readFile, writeFile, chmod} from "node:fs/promises";
import {randomBytes, createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {Miniflare, convertV4MiniflareOptions} from "miniflare";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0)
  throw new Error("请先停止8787服务，避免同时打开持久数据库");
const references = JSON.parse(await readFile(".tmp/reference-homes.json", "utf8"));
const base = references["reference-3"];
const mf = new Miniflare(convertV4MiniflareOptions({modules: true, scriptPath: ".tmp/index.js", compatibilityDate: "2026-11-03",
  d1Databases: ["DB"], resourcePersistencePath: ".wrangler/state/local-cos",
  bindings: {APP_ENV: "local-cos", DEFAULT_HOME_ID: "demo", COS_BUCKET: "", COS_REGION: "", CDN_BASE_URL: ""}}));
try {
  const db = await mf.getD1Database("DB");
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("原持久数据库不存在");
  const credentials = {};
  for (const kind of ["basic", "limit"]) {
    const id = `qa-navigation-${kind}-20261104`, plan = kind === "basic" ? "basic" : "advanced";
    const menus = [
      {id: "home", kind: "home", name: "首页", fixed: true, enabled: true, orderNumber: 1},
      {id: "works", kind: "works", name: "作品", fixed: true, enabled: true, collectionId: "default", orderNumber: 2},
      {id: "services", kind: "services", name: "套餐", fixed: false, enabled: false, orderNumber: 6},
      {id: "about", kind: "about", name: "关于", fixed: false, enabled: true, orderNumber: 5},
    ];
    if (kind === "limit") for (const [index, name] of ["客片", "样片", "婚礼"].entries()) menus.push({
      id: `extra-${index + 1}`, kind: "works", name, fixed: false, enabled: index < 2, orderNumber: index < 2 ? 3 + index : 7,
      collectionId: `collection-${index + 1}`, icon: `/static/navigator/menu${index + 1}.png`, selectedIcon: `/static/navigator/menu${index + 1}-active.png`,
    });
    const categories = [{id: "category-default", name: "默认分类", cover: base.covers[0], collectionId: "default"}];
    const works = [{...base.works[0], id: "work-default", name: "默认作品", collectionId: "default", categoryId: "category-default", categoryIds: ["category-default"], categoryNames: ["默认分类"]}];
    if (kind === "limit") {
      categories.push({id: "category-extra", name: "客片分类", cover: base.covers[0], collectionId: "collection-1"});
      works.push({...base.works[1], id: "work-extra", name: "客片作品", collectionId: "collection-1", categoryId: "category-extra", categoryIds: ["category-extra"], categoryNames: ["客片分类"]});
    }
    const home = {...base, id, name: kind === "basic" ? "导航基础版验收" : "导航上限验收", menus, works, categories, workTitle: "作品", serviceTitle: "套餐",
      memberStatus: kind === "basic" ? 1 : 2, workDisplay: {classifyStyle: 0, layoutType: 0, opusShowPosition: 0, hideAll: false}};
    await db.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING")
      .bind(id, plan, JSON.stringify(home), 1, (kind === "basic" ? 20 : 40) * 1024 ** 3).run();
    const code = randomBytes(32).toString("hex"), expiresAt = Math.floor(Date.now() / 1000) + 86400;
    await db.prepare("INSERT INTO access_codes(code_hash,tenant_id,expires_at) VALUES(?,?,?)")
      .bind(createHash("sha256").update(code).digest("hex"), id, expiresAt).run();
    credentials[kind] = {code, homeId: id, expiresAt};
  }
  const file = ".tmp/navigation-qa-access.json";
  await writeFile(file, JSON.stringify(credentials, null, 2) + "\n", {mode: 0o600}); await chmod(file, 0o600);
  console.log(JSON.stringify({tenants: Object.values(credentials).map(item => item.homeId), originalRowsPreserved: true, credentialFile: file}));
} finally {await mf.dispose();}
