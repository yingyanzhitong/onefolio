const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

(async () => {
  const source = '../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/pages/sub-index/people-manage';
  const wxml = await fs.readFile(`${source}/index.wxml`, 'utf8'), js = await fs.readFile(`${source}/index.js`, 'utf8');
  const urls = [...wxml.matchAll(/src="(https:[^"]+)"/g)].map(match => match[1]);
  assert.equal(urls.length, 4); urls.push(js.match(/imageUrl: "([^"]+)"/)[1]);
  const directory = 'src/packages/collaboration/assets'; await fs.mkdir(directory, {recursive: true});
  const results = await Promise.allSettled(urls.map(async (url, index) => {
    const response = await fetch(url); assert.equal(response.status, 200);
    const mime = response.headers.get('content-type'); assert.equal(mime, index === 4 ? 'image/jpeg' : 'image/png');
    const bytes = Buffer.from(await response.arrayBuffer()), file = path.join(directory, index === 4 ? 'share.jpg' : `intro-${index + 1}.png`);
    await fs.writeFile(file, bytes);
    return {url, file, mime, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')};
  }));
  for (const result of results) if (result.status === 'rejected') throw result.reason;
  const files = results.map(result => result.value), totalBytes = files.reduce((count, file) => count + file.bytes, 0);
  assert(totalBytes < 2 * 1024 ** 2);
  await fs.writeFile('evidence/visual-reference/2026-11-05/collaboration-assets.json', JSON.stringify({checkedAt: new Date().toISOString(), originalBytesPreserved: true, files, totalBytes, delivery: 'weapp-subpackage-local-assets', newCosUpload: false, wholeFeatureAccepted: false}, null, 2) + '\n');
  console.log({assets: files.length, totalBytes});
})().catch(error => {console.error(error.message); process.exitCode = 1;});
