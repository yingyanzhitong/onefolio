import test from "node:test";
import assert from "node:assert/strict";
import { nativeContext, nativeHome } from "./native-context.mjs";
import {
  loadPortfolio,
  writePortfolio,
} from "../.tmp/node/portfolio-store.mjs";
const home = (id) => ({
  ...nativeHome(id),
  categories: [{ id: "cat", name: "分类", cover: "" }],
  works: Array.from({ length: 75 }, (_, i) => ({
    id: "work" + String(i).padStart(3, "0"),
    name: "作品" + i,
    cover: "https://test/" + i + ".jpg",
    images: ["https://test/" + i + ".jpg"],
    categoryId: "cat",
    description: "详情" + i,
    published: i !== 1,
    detail: {
      media: [{ id: "photo", url: "https://test/" + i + ".jpg", type: 0 }],
    },
    ...(i === 2 ? { accessPasswordHash: "hash-private" } : {}),
  })),
});
test("公开主页卡片、游标与按需详情保留可见性，版本变更立即淘汰缓存", async (t) => {
  const s = await nativeContext({ home });
  t.after(() => s.dispose());
  const get = async (path) => {
    const response = await s.request(path, { token: "" });
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  };
  const first = await get("/v1/public/homes/a?view=cards");
  assert(first.worksPaged);
  assert(first.works.length <= 38);
  assert(!JSON.stringify(first).includes("hash-private"));
  assert.deepEqual(await get("/v1/public/homes/a?view=cards"), first);
  let cursor = "",
    ids = [];
  do {
    const page = await get(
      "/v1/public/homes/a/works?limit=17&category=cat" +
        (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
    );
    ids.push(...page.items.map((row) => row.id));
    cursor = page.nextCursor;
  } while (cursor);
  assert.equal(ids.length, 74);
  assert.equal(new Set(ids).size, 74);
  assert(!ids.includes("work001"));
  const detail = await get("/v1/public/homes/a/works/work074");
  assert.equal(detail.work.images.length, 1);
  assert.equal(detail.work.detail.media.length, 1);
  const locked = await get("/v1/public/homes/a/works/work002");
  assert(locked.work.locked);
  assert.deepEqual(locked.work.images, []);
  const oldPage = await get("/v1/public/homes/a/works?limit=1");
  const before = await loadPortfolio(s.db, "a"),
    changed = JSON.parse(before.home_json);
  changed.works = changed.works.filter((work) => work.id !== "work000");
  await s.db.transaction((tx) => writePortfolio(tx, before, changed));
  const after = await get("/v1/public/homes/a?view=cards");
  assert(!after.works.some((row) => row.id === "work000"));
  assert.equal(
    (
      await s.request(
        "/v1/public/homes/a/works?cursor=" +
          encodeURIComponent(oldPage.nextCursor),
        { token: "" },
      )
    ).status,
    409,
  );
  const grouping = await loadPortfolio(s.db, "a"),
    grouped = JSON.parse(grouping.home_json);
  grouped.menus = [{ kind: "works", fixed: true, collectionId: "main" }];
  grouped.works.find((work) => work.id === "work073").collectionId = "other";
  await s.db.transaction((tx) => writePortfolio(tx, grouping, grouped));
  const collection = await get("/v1/public/homes/a/works?collection=other");
  assert.deepEqual(
    collection.items.map((work) => work.id),
    ["work073"],
  );
  const legacyCollection = await get(
    "/v1/public/homes/a/works?collection=main&limit=100",
  );
  assert.equal(legacyCollection.items.length, 72);
  const current = await loadPortfolio(s.db, "a");
  await s.db.transaction((tx) =>
    writePortfolio(tx, current, JSON.parse(current.home_json), 0),
  );
  assert.equal(
    (await s.request("/v1/public/homes/a?view=cards", { token: "" })).status,
    404,
  );
  assert.equal(
    (await s.request("/v1/public/homes/a/works/work074", { token: "" })).status,
    404,
  );
});
