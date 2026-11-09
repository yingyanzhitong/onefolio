const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const automator = require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator");

(async () => {
  const qa = JSON.parse(await fs.readFile("backend/.tmp/profile-qa-session.json", "utf8"));
  const original = JSON.parse(await fs.readFile("backend/.tmp/social-original-fields.json", "utf8"));
  const previous = JSON.parse(await fs.readFile("backend/.tmp/social-original-session.json", "utf8"));
  assert.equal(original.homeId, qa.homeId);
  const headers = {Authorization: `Bearer ${qa.token}`, "Content-Type": "application/json"};
  async function owner() {
    const response = await fetch("http://127.0.0.1:8787/v1/me", {headers});
    assert.equal(response.status, 200); return response.json();
  }
  const before = await owner();
  const response = await fetch("http://127.0.0.1:8787/v1/me/home", {method: "PATCH", headers, body: JSON.stringify(original.patch)});
  assert.equal(response.status, 200);
  const after = await owner();
  assert.equal(after.quota.usedBytes, before.quota.usedBytes);
  for (const field of ["wechat", "synopsis", "finderUserName"]) assert.equal(after.home[field] || "", original.patch[field] || "");
  for (const [field, key] of [["redbookQr", "redbookQrMediaId"], ["douyinQr", "douyinQrMediaId"]]) {
    if (!original.patch[key]) assert(!after.home[field]);
    else assert(new URL(after.home[field]).pathname.includes(original.patch[key]));
  }
  const mp = await automator.connect({wsEndpoint: "ws://127.0.0.1:9422"});
  try {
    await mp.evaluate(value => {if (value) wx.setStorageSync("yingji.session", value); else wx.removeStorageSync("yingji.session"); return true;}, previous);
    const page = await mp.reLaunch("/pages/home/index"); await page.waitFor(".action-manage");
  } finally {await mp.disconnect();}
  const demoResponse = await fetch("http://127.0.0.1:8787/v1/me", {headers: {Authorization: `Bearer ${previous.token}`}});
  assert.equal(demoResponse.status, 200);
  const demo = await demoResponse.json();
  const result = {checkedAt: new Date().toISOString(), originalReferencesRestored: true, quotaRetained: true, qaUsedBytes: after.quota.usedBytes,
    originalSessionRestored: demo.home.id === previous.homeId, restoredHomeId: demo.home.id, demoWorks: demo.home.works.length, demoUsedBytes: demo.quota.usedBytes,
    cloudObjectsPurged: false, productionCompared: false};
  await fs.writeFile("evidence/visual-reference/2026-11-04/social-fixture-restoration.json", JSON.stringify(result, null, 2) + "\n");
  await fs.rename("backend/.tmp/social-original-fields.json", `backend/.tmp/social-restored-fields-${Date.now()}.json`);
  console.log(JSON.stringify(result));
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
