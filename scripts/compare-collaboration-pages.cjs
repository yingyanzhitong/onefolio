const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare} = require('./compare-template-matrix.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/collaboration-paired-restored-capture.json`));
  const target = JSON.parse(await fs.readFile(`${directory}/collaboration-paired-migrated-capture.json`));
  const assets = JSON.parse(await fs.readFile(`${directory}/collaboration-assets.json`));
  const wxml = await fs.readFile('../wechat-replica/wxc53e069917cafc6a/recovery-admin-2026-11-04/restored/pages/sub-index/people-manage/index.wxml', 'utf8');
  for (const item of assets.files.slice(0, 4)) {
    assert(wxml.includes(item.url));
    assert.equal(hash(await fs.readFile(item.file.replace('src/packages/collaboration/assets/', 'dist/packages/collaboration/static/'))), item.sha256);
  }
  assert.equal(source.screenshots.length, 3); assert.equal(target.screenshots.length, 3);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, sameFixturePhone: '18800001104', originalImageBytesVerified: true, actualNativePanelsAccepted: false, frames: []};
  for (const frame of source.screenshots) {
    const migrated = target.screenshots.find(item => item.name === frame.name); assert(migrated);
    assert.equal(migrated.nativeChoiceMocked, frame.nativeChoiceMocked);
    for (const shot of [frame, migrated]) assert.equal(hash(await fs.readFile(shot.file)), shot.sha256);
    const output = {name: frame.name, source: frame, target: migrated, nativeChoiceMocked: frame.nativeChoiceMocked, ...await compare(frame.file, migrated.file, `${directory}/collaboration-difference-${frame.name}.png`), geometry: []};
    for (const [key, previous] of Object.entries(source.geometry[frame.name])) {
      const current = target.geometry[frame.name][key]; assert(current);
      const error = Math.max(...['width', 'height'].map(key => Math.abs(previous.size[key] - current.size[key])), ...['top', 'left'].map(key => Math.abs(previous.offset[key] - current.offset[key])));
      output.geometry.push({key, source: previous, target: current, maxError: error, passed: error <= 2});
    }
    output.fixtureVisualGatePassed = output.visualThresholdsMet && output.geometry.every(item => item.passed);
    result.frames.push(output);
  }
  result.localFixtureVisualGatePassed = result.frames.every(frame => frame.fixtureVisualGatePassed);
  await fs.writeFile(`${directory}/collaboration-paired-comparison.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result.frames.map(frame => ({name: frame.name, ssim: frame.ssim, changed: frame.changedRatio, boundary: Math.max(...frame.geometry.map(item => item.maxError)), nativeChoiceMocked: frame.nativeChoiceMocked, visualPassed: frame.fixtureVisualGatePassed})));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
