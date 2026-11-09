const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {
  createHash
} = require('node:crypto');
const {
  compare
} = require('./compare-template-matrix.cjs');
const themeMatrix=process.env.WORK_LIST_THEME_MATRIX==='1',suite=themeMatrix?'work-theme':'work-list';
const directory = 'evidence/visual-reference/2026-11-05';
(async () => {
  const source = JSON.parse(await fs.readFile(`${directory}/${suite}-paired-restored-capture.json`)),
    target = JSON.parse(await fs.readFile(`${directory}/${suite}-paired-migrated-capture.json`));
  assert.equal(source.screenshots.length, themeMatrix?40:17);
  assert.equal(target.screenshots.length, themeMatrix?40:17);
  const result = {
    checkedAt: new Date().toISOString(),
    productionCompared: false,
    wholeFeatureAccepted: false,
    nativeMocksUsed: false,
    frames: []
  };
  for (const frame of source.screenshots) {
    const next = target.screenshots.find(item => item.name === frame.name);
    assert(next);
    if(themeMatrix){
      const template=Number(frame.name.split('-')[1]);
      for(const capture of[source,target]){
        const geometry=capture.geometry[frame.name],state=capture.observations.find(item=>item.name===frame.name);
        assert.equal(Boolean(geometry['.m-tabbar']),template!==8,`模板${template}底部导航显隐错误`);
        assert(!geometry['.fix-bottom']&&!geometry['.m-tabs'],`模板${template}不应出现旧页操作条或作品套餐页签`);
        assert(geometry['.m-header']);
        const expected=frame.name.endsWith('-end')?21:frame.name.endsWith('-vertical-child')?7:15;
        assert.equal(state.items+state.waterfallItems,expected,`作品条数错误 ${frame.name}`);
      }
    }
    for (const shot of [frame, next]) assert.equal(createHash('sha256').update(await fs.readFile(shot.file)).digest('hex'), shot.sha256);
    const output = {
      name: frame.name,
      source: frame,
      target: next,
      ...(await compare(frame.file, next.file, `${directory}/${suite}-difference-${frame.name}.png`)),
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
  await fs.writeFile(`${directory}/${suite}-paired-comparison.json`, JSON.stringify(result, null, 2) + '\n');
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
