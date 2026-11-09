import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { referenceHome } from './reference-home.mjs';
const cases = JSON.parse(await fs.readFile(process.env.HOME_INPUT_CASE_FILE || 'backend/.tmp/template-cases.json'));
const ids = (process.env.HOME_TEMPLATE_IDS || '1,2,3,4,5,7,8,10').split(',').map(Number);
const suite = process.env.HOME_CAPTURE_SUITE || 'home-current';
const fields = ['templateId', 'name', 'synopsis', 'logo', 'covers', 'coverVideo', 'videoUrl', 'phone', 'wechat', 'qrCode', 'address', 'district', 'douyinQr', 'redbookQr', 'finderUserName', 'memberStatus', 'workTitle', 'serviceTitle', 'previewWorkLimit', 'workDisplay', 'showWorkNames'];
const project = h => Object.fromEntries([...fields.map(k => [k, h[k] ?? '']), ['showAllCategories', h.showAllCategories !== false], ['bookingEnabled', Boolean(h.bookingEnabled)], ['categories', h.categories.map(x => ({ id: x.id, name: x.name, cover: x.cover }))], ['works', h.works.map(x => ({ id: x.id, name: x.name, cover: x.cover, cutCover: x.cutCover || '', picTotal: x.picTotal, categoryIds: x.categoryIds }))], ['services', h.services.map(x => ({ id: x.id, name: x.name, cover: x.cover, amount: x.amount }))]]);
const canonical = x => JSON.stringify(x), results = [];
for (const [id, item] of Object.entries(cases)) {
    if (!ids.includes(item.actualTemplateId) || item.errors.length)
        continue;
    const response = await fetch('http://127.0.0.1:8787/v1/public/homes/reference-' + item.actualTemplateId);
    if (!response.ok)
        throw Error('HTTP ' + response.status);
    const target = await response.json(), a = project(referenceHome(item)), b = project(target), mismatches = Object.keys(a).filter(k => canonical(a[k]) !== canonical(b[k]));
    results.push({ template: item.actualTemplateId, originalPublicUserId: id, categoryEndpoint: item.actualTemplateId === 5 ? "/opusClassify/pageList" : "/opusClassify/list", homeId: target.id, mismatchedFields: mismatches, sourceSha256: createHash('sha256').update(canonical(a)).digest('hex'), targetSha256: createHash('sha256').update(canonical(b)).digest('hex') });
}
const result = { checkedAt: new Date().toISOString(), fields, defaultNormalization: 'showAllCategories缺省与true均按页面条件!==false展示全部；bookingEnabled缺省与false均不显示预约入口', results, allMatched: results.every(x => !x.mismatchedFields.length), originalNativeCompared: false };
await fs.writeFile(`evidence/visual-reference/2026-11-05/${suite}-input-contract.json`, JSON.stringify(result, null, 2) + '\n');
if (!result.allMatched)
    throw Error('首页渲染输入不一致');
console.log({ homes: results.length, allMatched: true });
