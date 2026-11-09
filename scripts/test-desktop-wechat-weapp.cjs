const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const Launcher =
  require("../backend/.tmp/weapp-automation/node_modules/miniprogram-automator/out/Launcher").default;
const compareVersion = require("../backend/.tmp/weapp-automation/node_modules/licia/cmpVersion");
const base = "http://127.0.0.1:8793";
const output = require("node:path").resolve(
  __dirname,
  "../evidence/wechat-desktop/2026-11-06",
);

async function post(path, data, token) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json();
  assert(response.ok, JSON.stringify(body));
  return body;
}
async function waitForConfirmation(page) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await page.$(".desktop-login-confirm")) return;
    await page.waitFor(200);
  }
  assert.fail(await (await page.$(".desktop-login-message")).text());
}

(async () => {
  // DevTools 2.02 returns SDKVersion through wx.getSystemInfoSync.
  const mp = await new Launcher().connectTool({
    wsEndpoint: "ws://127.0.0.1:9433",
  });
  const report = {
    provider:
      "simulated wx.login and wx.request responses; captured phone requests replayed against real HTTP routes and D1 with simulated WeChat upstream",
    nativeRequestTransportVerified: false,
    transportLimitation:
      "DevTools rejected the local HTTP domain despite urlCheck=false in the isolated project configuration",
    checks: [],
    passed: false,
  };
  let previous;
  let storageSaved = false;
  try {
    const info = await mp.systemInfo();
    assert(compareVersion(info.SDKVersion, "2.7.3") >= 0);
    report.sdkVersion = info.SDKVersion;
    previous = await mp.evaluate(
      () => wx.getStorageSync("yingji.session") || null,
    );
    storageSaved = true;
    await mp.evaluate(() => {
      wx.removeStorageSync("yingji.session");
      wx.desktopLoginQaRequests = [];
    });
    await mp.mockWxMethod("login", {
      code: "qa-desktop-login-code",
      errMsg: "login:ok",
    });
    const phoneSession = await post("/v1/auth/wechat", {
      code: "qa-desktop-login-code",
      agreementAccepted: true,
    });
    const account = await (
      await fetch(base + "/v1/me", {
        headers: { authorization: "Bearer " + phoneSession.token },
      })
    ).json();
    const responses = { "/v1/auth/wechat": phoneSession, "/v1/me": account };
    async function mockTicket(ticket) {
      const route = "/v1/auth/desktop-wechat/" + ticket.id;
      const scanned = await post(route + "/scan", {});
      responses[route + "/scan"] = scanned;
      responses[route + "/confirm"] = { ...scanned, status: "approved" };
      responses[route + "/deny"] = { ...scanned, status: "denied" };
      await mp.mockWxMethod(
        "request",
        function (options, values) {
          const route = options.url.replace("http://127.0.0.1:8793", "");
          wx.desktopLoginQaRequests.push({
            route,
            data: options.data,
            header: options.header,
          });
          return {
            statusCode: values[route] ? 200 : 404,
            data: values[route] || {},
            errMsg: "request:ok",
          };
        },
        responses,
      );
      return route;
    }
    const ticket = await post("/v1/auth/desktop-wechat", {
      agreementAccepted: true,
    });
    const route = await mockTicket(ticket);
    let page = await mp.reLaunch(
      "/pages/desktop-login/index?scene=" + ticket.id,
    );
    await waitForConfirmation(page);
    assert.equal(
      String(
        await (await page.$(".desktop-login-confirm")).property("disabled"),
      ),
      "true",
    );
    report.checks.push({
      action: "phone-requires-agreement-without-computer-code",
      passed: true,
    });
    assert.equal(await page.$(".desktop-login-code"), null);
    await (await page.$(".check-box")).tap();
    await page.waitFor(300);
    assert.equal(
      String(
        await (await page.$(".desktop-login-confirm")).property("disabled"),
      ),
      "false",
    );
    await mp.screenshot({ path: output + "/phone-confirmation.png" });
    await (await page.$(".desktop-login-confirm")).tap();
    for (let attempt = 0; attempt < 60; attempt++) {
      if (
        (await (await page.$(".desktop-login-message")).text()).includes(
          "已确认",
        )
      )
        break;
      await page.waitFor(150);
    }
    assert(
      (await (await page.$(".desktop-login-message")).text()).includes(
        "已确认",
      ),
    );
    const requests = await mp.evaluate(() => wx.desktopLoginQaRequests);
    const loginRequest = requests.find(
      (item) => item.route === "/v1/auth/wechat",
    );
    assert.deepEqual(loginRequest.data, {
      code: "qa-desktop-login-code",
      agreementAccepted: true,
    });
    const confirmRequest = requests.find(
      (item) => item.route === route + "/confirm",
    );
    assert.deepEqual(confirmRequest.data, {
      approve: true,
      agreementAccepted: true,
    });
    assert.equal(
      confirmRequest.header.Authorization,
      "Bearer " + phoneSession.token,
    );
    await post(route + "/confirm", confirmRequest.data, phoneSession.token);
    const claimed = await post(route + "/poll", { secret: ticket.secret });
    assert.equal(claimed.status, "claimed");
    assert.equal(claimed.homeId, "demo");
    report.checks.push({
      action: "phone-wechat-login-and-confirm-payload-reuses-same-pc-account",
      passed: true,
    });
    await mp.screenshot({ path: output + "/phone-approved.png" });
    const cancelled = await post("/v1/auth/desktop-wechat", {
      agreementAccepted: true,
    });
    const cancelledRoute = await mockTicket(cancelled);
    page = await mp.reLaunch(
      "/pages/desktop-login/index?scene=" + cancelled.id,
    );
    await waitForConfirmation(page);
    await (await page.$(".desktop-login-cancel")).tap();
    await page.waitFor(400);
    const denial = (await mp.evaluate(() => wx.desktopLoginQaRequests)).find(
      (item) => item.route === cancelledRoute + "/deny",
    );
    assert(denial);
    await post(cancelledRoute + "/deny", denial.data);
    assert.equal(
      (await post(cancelledRoute + "/poll", { secret: cancelled.secret }))
        .status,
      "denied",
    );
    report.checks.push({
      action: "phone-cancel-sends-denial-and-invalidates-pc-login",
      passed: true,
    });
    await mp.screenshot({ path: output + "/phone-denied.png" });
    report.passed = true;
  } catch (error) {
    report.error = String(error);
    await mp
      .screenshot({ path: output + "/phone-failure.png" })
      .catch(() => {});
  } finally {
    await mp.restoreWxMethod("login").catch(() => {});
    await mp.restoreWxMethod("request").catch(() => {});
    if (storageSaved) {
      report.originalSessionRestored = await mp.evaluate((value) => {
        if (value) wx.setStorageSync("yingji.session", value);
        else wx.removeStorageSync("yingji.session");
        delete wx.desktopLoginQaRequests;
        return JSON.stringify(wx.getStorageSync("yingji.session") || null) === JSON.stringify(value);
      }, previous).catch(() => false);
      if (!report.originalSessionRestored) report.passed = false;
    }
    await fs.mkdir(output, { recursive: true });
    await fs.writeFile(
      output + "/phone-verification.json",
      JSON.stringify(report, null, 2) + "\n",
    );
    await mp.disconnect();
  }
  console.log(JSON.stringify(report));
  if (!report.passed) process.exitCode = 1;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
