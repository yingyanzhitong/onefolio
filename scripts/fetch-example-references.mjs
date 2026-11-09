import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { referenceHome } from "./reference-home.mjs";
const directory = "backend/.tmp",
  evidence = "evidence/visual-reference/2026-11-05";
const responses = {},
  failures = [],
  profiles = {};
async function query(endpoint, data) {
  const response = await fetch("https://www.toshow.cc/vhome" + endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw Error(`HTTP ${response.status}`);
  const result = await response.json();
  if (result.code !== 200) throw Error(`API ${result.code}`);
  return result.data;
}
await mkdir(directory, {
  recursive: true
});
const types = JSON.parse(await readFile(`${directory}/public-case-types.json`)).data;
const first = JSON.parse(await readFile(`${directory}/public-case-list.json`)).data;
responses["/caseReferralType/list"] = types;
const entries = [...first.items];
for (let page = 2; entries.length < first.total; page++) {
  const result = await query("/caseReferral/pageList", {
    pageIndex: page,
    pageSize: 10,
    param: {
      caseTypeId: ""
    }
  });
  if (!result.items.length || result.total !== first.total) throw Error("公开案例目录在读取中变化，请重新读取");
  entries.push(...result.items);
}
if (new Set(entries.map(item => item.id)).size !== first.total) throw Error("公开案例目录重复或不完整");
responses["/caseReferral/pageList"] = {
  items: entries,
  total: first.total
};
let cursor = 0;
async function fetchHome(item) {
  const uid = item.userId,
    values = {};
  try {
    const profile = await query("/user/showByUserId", {
      userId: uid
    });
    values["/user/showByUserId"] = profile;
    const menus = profile.navigationMenuList || [];
    const menu = menus.find(value => value.menuType === 2 && value.isFixed === 0) || menus.find(value => value.menuType === 2);
    const param = {
      userId: uid,
      collectionId: menu?.collectionId
    };
    for (const [endpoint, data] of [["/opusClassify/list", param], ["/opus/pageList", {
      pageIndex: 1,
      pageSize: 100,
      param: {
        ...param,
        isOpen: 0
      }
    }], ["/servicePackage/pageList", {
      pageIndex: 1,
      pageSize: 100,
      param: {
        userId: uid,
        isOpen: 0
      }
    }], ["/servicePackageClassify/list", {
      userId: uid
    }], ["/config/queryUserOpusDisplayConfig", param], ["/member/getUserMember", {
      userId: uid
    }]]) {
      try {
        const value = await query(endpoint, data);
        values[endpoint] = endpoint === "/member/getUserMember" ? {
          memberStatus: value.memberStatus
        } : value;
      } catch (error) {
        failures.push({
          caseId: String(item.id),
          endpoint,
          reason: error.message
        });
      }
    }
    const template = profile.useTemplateInfo?.templateId;
    if (!Number.isInteger(template) || template < 1 || template > 10) throw Error("案例使用尚未核对的模板");
    const home = referenceHome({
      responses: values,
      actualTemplateId: template
    }, `example-${uid}`);
    profiles[String(uid)] = {
      home,
      responses: values
    };
    console.log({
      caseId: item.id,
      template,
      works: home.works.length,
      services: home.services.length
    });
  } catch (error) {
    failures.push({
      caseId: String(item.id),
      endpoint: "/user/showByUserId",
      reason: error.message
    });
  }
}
await Promise.all([0, 1].map(async () => {
  while (cursor < entries.length) await fetchHome(entries[cursor++]);
}));
const snapshot = {
  fetchedAt: new Date().toISOString(),
  types,
  entries,
  profiles,
  responses,
  failures
};
const bytes = JSON.stringify(snapshot, null, 2) + "\n";
await writeFile(`${directory}/example-references.json`, bytes, {
  mode: 0o600
});
await writeFile(`${evidence}/examples-public-source.json`, JSON.stringify({
  fetchedAt: snapshot.fetchedAt,
  source: "原版公开案例只读接口，无Authentication",
  categories: types.map(item => ({
    id: String(item.id),
    name: item.name
  })),
  entries: entries.length,
  homes: Object.keys(profiles).length,
  failures,
  snapshotSHA256: createHash("sha256").update(bytes).digest("hex"),
  originalBusinessWrites: false,
  originalNativeScreenshots: 0,
  productionCompared: false,
  wholeFeatureAccepted: false
}, null, 2) + "\n");
console.log({
  categories: types.length,
  entries: entries.length,
  homes: Object.keys(profiles).length,
  failures: failures.length
});
