const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');

const directory = 'evidence/visual-reference/2026-11-05';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const provenance = JSON.parse(await fs.readFile(`${directory}/home-baseline-provenance.json`));
  const previous = JSON.parse(await fs.readFile(`${directory}/home-baseline-integrity.json`));
  const adapters = new Map(provenance.adapters.map(item => [item.file, item]));
  const failures = [];
  for (const file of provenance.files) {
    const adapter = adapters.get(file.file);
    if (adapter && adapter.beforeSha256 !== file.sha256) failures.push({file: file.file, reason: '适配前哈希与提取快照不符'});
    const actual = sha(await fs.readFile(path.join(provenance.referenceRoot, file.file)));
    if (actual !== (adapter?.afterSha256 || file.sha256)) failures.push({file: file.file, reason: '当前文件与已声明基准不符'});
  }
  for (const file of previous.fixtureFiles) {
    if (sha(await fs.readFile(path.join(provenance.referenceRoot, file.file))) !== file.sha256) failures.push({file: file.file, reason: '测试快照尚未恢复'});
  }
  const result = {checkedAt: new Date().toISOString(), immutableFiles: provenance.files.length, declaredAdapters: adapters.size, failures, passed: failures.length === 0, nativeMocksUsed: false, productionCompared: false, fixtureFiles: previous.fixtureFiles};
  await fs.writeFile(`${directory}/home-baseline-integrity.json`, JSON.stringify(result, null, 2) + '\n');
  console.log({files: result.immutableFiles, adapters: result.declaredAdapters, failures: failures.length});
  if (!result.passed) process.exitCode = 1;
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
