const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const {
  compare
} = require('./compare-template-matrix.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/official-paired-restored-capture.json`)),
    target = JSON.parse(await fs.readFile(`${directory}/official-paired-migrated-capture.json`));
  assert.equal(source.screenshots.length, 4);
  assert.equal(target.screenshots.length, 4);
  assert.deepEqual(source.paths, target.paths);
  const result = {
    checkedAt: new Date().toISOString(),
    productionCompared: false,
    wholeFeatureAccepted: false,
    sameCopiedPaths: true,
    nativeMocksUsed: false,
    frames: []
  };
  for (const frame of source.screenshots) {
    const next = target.screenshots.find(item => item.name === frame.name);
    assert(next);
    for (const shot of [frame, next]) assert.equal(createHash('sha256').update(await fs.readFile(shot.file)).digest('hex'), shot.sha256);
    const output = {
      name: frame.name,
      source: frame,
      target: next,
      ...(await compare(frame.file, next.file, `${directory}/official-difference-${frame.name}.png`)),
      geometry: []
    };
    for (const [selector, previous] of Object.entries(source.geometry[frame.name])) {
      const current = target.geometry[frame.name][selector];
      assert(current);
      const error = Math.max(...['width', 'height'].map(key => Math.abs(previous.size[key] - current.size[key])), ...['top', 'left'].map(key => Math.abs(previous.offset[key] - current.offset[key])));
      output.geometry.push({
        selector,
        source: previous,
        target: current,
        maxError: error,
        passed: error <= 2
      });
    }
    output.fixtureVisualGatePassed = output.visualThresholdsMet && output.geometry.every(item => item.passed);
    result.frames.push(output);
  }
  result.localFixtureVisualGatePassed = result.frames.every(frame => frame.fixtureVisualGatePassed);
  await fs.writeFile(`${directory}/official-paired-comparison.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result.frames.map(frame => ({
    name: frame.name,
    ssim: frame.ssim,
    changed: frame.changedRatio,
    boundary: Math.max(...frame.geometry.map(item => item.maxError)),
    passed: frame.fixtureVisualGatePassed
  })));
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
