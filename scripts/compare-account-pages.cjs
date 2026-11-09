const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare} = require('./compare-template-matrix.cjs');
const directory = 'evidence/visual-reference/2026-11-04';

(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/account-paired-restored-capture.json`));
  const target = JSON.parse(await fs.readFile(`${directory}/account-paired-migrated-capture.json`));
  assert.equal(source.documentSHA256, target.documentSHA256);
  const result = {checkedAt: new Date().toISOString(), productionCompared: false, wholeFeatureAccepted: false, sameContent: true, frames: []};
  for (const frame of source.screenshots) {
    const migrated = target.screenshots.find(item => item.name === frame.name); assert(migrated);
    for (const shot of [frame, migrated]) assert.equal(createHash('sha256').update(await fs.readFile(shot.file)).digest('hex'), shot.sha256);
    const output = {name: frame.name, source: frame, target: migrated, ...await compare(frame.file, migrated.file, `${directory}/account-difference-${frame.name}.png`), geometry: []};
    for (const [key, geometry] of Object.entries(source.geometry[frame.name])) {
      const current = target.geometry[frame.name][key];
      const maximum = Math.max(...['width', 'height'].map(key => Math.abs(geometry.size[key] - current.size[key])), ...['top', 'left'].map(key => Math.abs(geometry.offset[key] - current.offset[key])));
      output.geometry.push({key, source: geometry, target: current, maxError: maximum, passed: maximum <= 2});
    }
    output.sameStateVerified = !['password-hidden', 'password-tip'].includes(frame.name);
    if (!output.sameStateVerified) output.stateDifference = '恢复代码的type=password输入框截图仍显示合成明文，新版使用password布尔属性显示掩码。原版线上密码隐藏行为待核验。';
    output.fixtureGatePassed = output.sameStateVerified && output.visualThresholdsMet && output.geometry.every(item => item.passed);
    result.frames.push(output);
  }
  result.localFixtureVisualGatePassed = result.frames.every(item => item.fixtureGatePassed);
  await fs.writeFile(`${directory}/account-paired-comparison.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result.frames.map(frame => ({name: frame.name, ssim: frame.ssim, changed: frame.changedRatio, boundary: Math.max(...frame.geometry.map(item => item.maxError)), passed: frame.fixtureGatePassed})));
})().catch(error => {console.error(error.message); process.exitCode = 1;});
