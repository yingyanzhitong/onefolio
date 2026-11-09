import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
const base = process.argv[2] || "http://127.0.0.1:8787",
  local = base.startsWith("http://127.0.0.1:"),
  realCos = process.argv.includes("--real-cos"),
  accessFile = local
    ? realCos ? ".owner-access.local-cos.json" : ".owner-access.local.json"
    : ".owner-access.json";
const call = async (path, method = "GET", data, token) => {
  const response = await fetch(base + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  return { status: response.status, data: await response.json() };
};
const health = await call("/health");
assert.equal(health.status, 200);
assert.equal(health.data.ok, true);
if (realCos) {
  assert.equal(local, true, "真实COS联调仅用于本机API");
  assert.equal(health.data.environment, "local-cos");
  assert.equal(health.data.media.storage, "tencent-cos");
  assert.equal(health.data.media.localMock, false);
} else if (local) assert.equal(health.data.media.localMock, true);
const login = JSON.parse(await readFile(accessFile, "utf8"));
const auth = await call("/v1/auth/access-code", "POST", { code: login.code });
assert.equal(auth.status, 200);
const token = auth.data.token;
assert.equal(
  (await call("/v1/auth/access-code", "POST", { code: login.code })).status,
  401,
);
const me = await call("/v1/me", "GET", undefined, token);
assert.equal(me.status, 200);
const originalTemplate = me.data.home.templateId,
  originalWorks = me.data.home.works.length;
const selected = await call("/v1/me/home", "PATCH", { templateId: 10 }, token);
assert.equal(selected.status, 200);
assert.equal((await call("/v1/public/homes/demo")).data.templateId, 10);
await call("/v1/me/home", "PATCH", { templateId: originalTemplate }, token);
const checks = [
  "health",
  "one-time-login",
  "replay-rejected",
  "authenticated-profile",
  "template-persistence",
];
if (local) {
  for (const kind of ["image", "video"]) {
    const image = kind === "image",
      bytes = await readFile(
        image ? "../src/assets/demo/avatar.png" : ".tmp/fixture.mp4",
      ),
      mime = image ? "image/png" : "video/mp4";
    const ticket = await call(
      "/v1/me/uploads",
      "POST",
      {
        requestKey: crypto.randomUUID(),
        name: image ? "local.png" : "local.mp4",
        size: bytes.length,
        mime,
      },
      token,
    );
    assert.equal(ticket.status, 201);
    const form = new FormData();
    for (const [key, value] of Object.entries(ticket.data.upload.formData))
      form.set(key, value);
    form.set(
      "file",
      new Blob([bytes], { type: mime }),
      image ? "local.png" : "local.mp4",
    );
    const uploaded = await fetch(ticket.data.upload.url, {
      method: "POST",
      body: form,
    });
    if (uploaded.status !== 204) {
      const xml = await uploaded.text();
      throw new Error(`COS上传失败：HTTP ${uploaded.status}，${xml.match(/<Code>([^<]+)<\/Code>/)?.[1] || "未知错误"}`);
    }
    const done = await call(
      `/v1/me/uploads/${ticket.data.id}/complete`,
      "POST",
      {},
      token,
    );
    assert.equal(done.status, 200);
    assert.equal(
      (
        await call(
          `/v1/me/uploads/${ticket.data.id}/complete`,
          "POST",
          {},
          token,
        )
      ).status,
      200,
    );
    const work = await call(
      "/v1/me/works",
      "POST",
      {
        name: (realCos ? "COS联调" : "本地") + (image ? "图片测试" : "视频测试"),
        mediaIds: [ticket.data.id],
      },
      token,
    );
    assert.equal(work.status, 201);
    const downloaded = await fetch(done.data.url);
    assert.equal(downloaded.status, 200);
    assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), bytes);
    checks.push(kind + "-upload-publish-read");
  }
  assert.equal((await call("/v1/public/homes/demo")).data.works.length, originalWorks + 2);
} else {
  const upload = await call(
    "/v1/me/uploads",
    "POST",
    { requestKey: "smoke", name: "test.png", mime: "image/png", size: 10 },
    token,
  );
  assert.equal(upload.status, 503);
  assert.equal(upload.data.error.code, "MEDIA_NOT_CONFIGURED");
  checks.push("unconfigured-media-explicitly-blocked");
}
assert.equal((await call("/v1/auth/logout", "POST", {}, token)).status, 200);
assert.equal((await call("/v1/me", "GET", undefined, token)).status, 401);
checks.push("logout-revokes-session");
const result = {
  checkedOn: "2026-11-03",
  base,
  localMock: local && !realCos,
  ...(!realCos ? { cloudMediaRequests: 0 } : { cosVerified: true, cdnVerified: false }),
  passed: true,
  checks,
};
await writeFile(
  `../evidence/cloudflare/${local ? realCos ? "local-cos" : "local" : "remote"}-smoke.json`,
  JSON.stringify(result, null, 2),
);
console.log(JSON.stringify(result));
