import test from "node:test";
import assert from "node:assert/strict";
import {nativeContext, nativeHome} from "./native-context.mjs";
import {seedHome} from "./native-model.mjs";

const work = (id, fields = {}) => ({
  id, name: id, published: true, images: ["https://media.example.com/photo.jpg"],
  cover: "", categoryId: "", description: "", ...fields,
});

test("关注与粉丝按账号隔离，重复关注不会增加人数", async t => {
  const s = await nativeContext({home: id => ({...nativeHome(id), name: id === "a" ? "摄影师" : "访客小周"})});
  t.after(() => s.dispose());
  const route = "/v1/me/follows/home/a";
  const follow = {method: "PATCH", data: {following: true}};
  assert.equal((await s.request(route, {...follow, token: ""})).status, 401);
  assert.equal((await s.request(route, follow)).status, 400);
  assert.deepEqual(await (await s.request(route)).json(), {following: false, canFollow: false});
  const requests = await Promise.all([s.request(route, {...follow, tenant: "b"}), s.request(route, {...follow, tenant: "b"})]);
  for (const response of requests) assert.equal(response.status, 200, await response.clone().text());
  assert.deepEqual(await (await s.request(route, {tenant: "b"})).json(), {following: true});
  assert.deepEqual(await (await s.request("/v1/me/follows/summary")).json(), {followingCount: 0, followerCount: 1});
  assert.deepEqual(await (await s.request("/v1/me/follows/summary", {tenant: "b"})).json(), {followingCount: 1, followerCount: 0});
  const fans = await (await s.request("/v1/me/follows?kind=followers")).json();
  assert.deepEqual(fans, {items: [{id: "b", name: "访客小周", avatarUrl: "", canVisit: true}], nextBefore: 0});
  const following = await (await s.request("/v1/me/follows?kind=following", {tenant: "b"})).json();
  assert.deepEqual(following.items.map(item => item.id), ["a"]);

  await s.db.query("INSERT INTO visitor_blocks(tenant_id,actor_id,created_at) VALUES('a','b',1)");
  assert.equal((await s.request(route, {...follow, tenant: "b"})).status, 403);
  assert.deepEqual((await (await s.request("/v1/me/follows?kind=followers")).json()).items, []);
  assert.equal((await s.request(route, {method: "PATCH", data: {following: false}, tenant: "b"})).status, 200);
  await s.db.query("DELETE FROM visitor_blocks WHERE tenant_id='a' AND actor_id='b'");
  assert.deepEqual(await (await s.request(route, {tenant: "b"})).json(), {following: false});
});

test("关注后首次公开的新作才进入通知，支持已读和作品详情跳转", async t => {
  const history = work("history");
  const draft = work("draft", {published: false, accessPasswordHash: "test-password"});
  const s = await nativeContext({home: id => ({...nativeHome(id), works: id === "a" ? [history, draft] : []})});
  t.after(() => s.dispose());
  const follower = {tenant: "b"};
  const follow = following => s.request("/v1/me/follows/home/a", {...follower, method: "PATCH", data: {following}});
  const edit = (id, data) => s.request("/v1/me/works/" + id, {method: "PATCH", data});
  const notices = async (options = follower) => {
    const response = await s.request("/v1/me/notifications", options);
    assert.equal(response.status, 200, await response.clone().text());
    return (await response.json()).items.filter(item => item.path.startsWith("/packages/works/detail"));
  };
  assert.equal((await follow(true)).status, 200);
  assert.equal((await edit("history", {description: "编辑旧作品"})).status, 200);
  assert.equal((await edit("draft", {published: true})).status, 200);
  assert.deepEqual(await notices(), []);

  assert.equal((await edit("draft", {accessPassword: null})).status, 200);
  const [notification] = await notices();
  assert.equal(notification.path, "/packages/works/detail?id=draft&home=a");
  assert.equal(notification.readAt, 0);
  assert.equal((await s.request("/v1/public/homes/a/works/draft", follower)).status, 200);
  const read = await s.request("/v1/me/notifications/read", {...follower, method: "POST", data: {id: notification.id}});
  assert.equal(read.status, 200);
  assert((await notices())[0].readAt > 0);
  assert.deepEqual(await notices({tenant: "a"}), []);

  assert.equal((await edit("draft", {published: false})).status, 200);
  assert.deepEqual(await notices(), []);
  assert.equal((await edit("draft", {published: true})).status, 200);
  assert.deepEqual((await notices()).map(item => item.id), [notification.id]);

  const openDraft = work("draft");
  const newWork = work("new-work");
  await seedHome(s.db, "a", {...nativeHome("a"), works: [history, openDraft, newWork]}, {published: 0});
  assert.deepEqual(await notices(), []);
  await seedHome(s.db, "a", {...nativeHome("a"), works: [history, openDraft, newWork]}, {published: 1});
  assert.deepEqual((await notices()).map(item => item.content), ["new-work", "draft"]);

  assert.equal((await follow(false)).status, 200);
  await seedHome(s.db, "a", {...nativeHome("a"), works: [history, openDraft, newWork, work("after-unfollow")]});
  assert.equal((await follow(true)).status, 200);
  assert.deepEqual((await notices()).map(item => item.content), ["new-work", "draft"]);
});

test("协作者无法读取主账号关注数据，访客主页的关注操作仍归个人", async t => {
  const s = await nativeContext();
  t.after(() => s.dispose());
  await s.db.query("INSERT INTO collaboration_members(owner_id,member_id,permission,created_at) VALUES('a','b','full',1)");
  const switchResult = await s.request("/v1/me/collaboration/switch", {tenant: "b", method: "POST", data: {workspaceId: "a"}});
  assert.equal(switchResult.status, 200, await switchResult.clone().text());
  const {token} = await switchResult.json();
  const follow = {method: "PATCH", data: {following: true}};
  assert.equal((await s.request("/v1/me/follows/home/a", {token, ...follow})).status, 200);
  assert.deepEqual(await (await s.request("/v1/me/follows/summary", {tenant: "b"})).json(), {followingCount: 1, followerCount: 0});
  assert.equal((await s.request("/v1/me/follows/summary", {token})).status, 403);
  assert.equal((await s.request("/v1/me/follows?kind=followers", {token})).status, 403);

  assert.equal((await s.request("/v1/me/follows/home/b", follow)).status, 200);
  await seedHome(s.db, "b", {...nativeHome("b"), works: [work("new-work")]});
  const personal = await (await s.request("/v1/me/notifications")).json();
  const shared = await (await s.request("/v1/me/notifications", {token})).json();
  assert(personal.items.some(item => item.path === "/packages/works/detail?id=new-work&home=b"));
  assert.deepEqual(shared.items, personal.items.filter(item => !item.path.includes("new-work")));
  assert.equal(shared.unreadCount, personal.unreadCount - 1);
});
