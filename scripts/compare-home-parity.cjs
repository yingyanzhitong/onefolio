const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { compare } = require('./compare-template-matrix.cjs');
const { readArrowPoses, matchArrowPoses } = require('./home-arrow-pose.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
const suite = process.env.HOME_CAPTURE_SUITE || 'home-current';
const expectedStates = (process.env.HOME_TEMPLATE_IDS || '1,2,3,4,5,7,8,10').split(',').length * 3;
(async () => {
    const source = JSON.parse(await fs.readFile(`${directory}/${suite}-restored-capture.json`));
    const target = JSON.parse(await fs.readFile(`${directory}/${suite}-migrated-capture.json`));
    const input = JSON.parse(await fs.readFile(`${directory}/${suite}-input-contract.json`));
    assert(source.passed && target.passed, '完整采集未通过，不能生成通过结论');
    assert.equal(source.screenshots.length, expectedStates);
    assert.equal(target.screenshots.length, expectedStates);
    const output = { checkedAt: new Date().toISOString(), sourceType: source.referenceType, targetType: target.referenceType, productionCompared: false, originalNativeCompared: false, wholeAppAccepted: false, browserRendered: false, nativeMocksUsed: false, inputContract: input, frames: [] };
    for (const a of source.screenshots) {
        const b = target.screenshots.find(item => item.name === a.name);
        assert(b);
        for (const frame of [a, b])
            assert.equal(createHash('sha256').update(await fs.readFile(frame.file)).digest('hex'), frame.sha256);
        const states = [source, target].map(c => c.observations.find(item => item.name === a.name));
        const frame = { name: a.name, source: a, target: b, sameAnimationFrameVerified: states.every(v => v.sameAnimationFrameVerified), sourceScrollTop: states[0].nativeScrollTop, targetScrollTop: states[1].nativeScrollTop, scrollError: Math.abs(states[0].nativeScrollTop - states[1].nativeScrollTop), bottomExtentError: a.name.endsWith('-bottom') ? Math.abs((states[0].bottomExtentBeforeAlignment ?? states[0].nativeScrollTop) - (states[1].bottomExtentBeforeAlignment ?? states[1].nativeScrollTop)) : 0, arrowPoseVerified: ![5, 9].includes(states[0].template), geometry: [] };
        if ([5, 9].includes(states[0].template)) {
            const measured = [];
            for (const [index, capture] of [source, target].entries()) {
                const recorded = states[index].visibleArrowPoses;
                assert(Array.isArray(recorded), '缺少可见箭头取证');
                const width = capture.geometry[a.name]['.contact'][0].size.width;
                const poses = await readArrowPoses(index === 0 ? a.file : b.file, recorded.map(p => p.wrapper), width);
                assert.equal(poses.length, recorded.length);
                for (const [i, pose] of poses.entries()) {
                    assert.deepEqual(pose.bounds, recorded[i].bounds, '原图中的箭头位置与记录不一致');
                    assert.equal(pose.darkPixels, recorded[i].darkPixels);
                    pose.index = recorded[i].index;
                }
                measured.push(poses);
            }
            frame.arrowPoseComparison = matchArrowPoses(measured[0], measured[1]);
            frame.arrowPoseVerified = frame.arrowPoseComparison.passed;
            frame.arrowPoseMethod = '从完整原生截图检测箭头深色像素边界，四条边误差≤1 CSS px；该分析区域不改变整张图的SSIM或像素差计算范围';
        }
        if (frame.sameAnimationFrameVerified)
            Object.assign(frame, await compare(a.file, b.file, `${directory}/${suite}-difference-${a.name}.png`));
        for (const selector of new Set([...Object.keys(source.geometry[a.name]), ...Object.keys(target.geometry[a.name])])) {
            const originalSource = source.geometry[a.name][selector] || [], originalTarget = target.geometry[a.name][selector] || [];
            const visible = b => b.size.width > 0 && b.size.height > 0;
            const previous = originalSource.filter(visible), current = originalTarget.filter(visible);
            if (!previous.length && !current.length)
                continue;
            const row = { selector, sourceCount: previous.length, targetCount: current.length, zeroAreaSourceCount: originalSource.length - previous.length, zeroAreaTargetCount: originalTarget.length - current.length, items: [] };
            for (let i = 0; i < Math.max(previous.length, current.length); i++) {
                const p = previous[i], n = current[i], maxError = p && n ? Math.max(...['width', 'height'].map(k => Math.abs(p.size[k] - n.size[k])), ...['left', 'top'].map(k => Math.abs(p.offset[k] - n.offset[k]))) : null;
                row.items.push({ index: i, source: p, target: n, maxError, passed: maxError !== null && maxError <= 2 });
            }
            row.passed = row.sourceCount === row.targetCount && row.items.every(v => v.passed);
            frame.geometry.push(row);
        }
        frame.localVisualGatePassed = frame.sameAnimationFrameVerified && frame.arrowPoseVerified && frame.scrollError <= 2 && frame.bottomExtentError <= 2 && frame.visualThresholdsMet && frame.geometry.every(v => v.passed);
        output.frames.push(frame);
    }
    output.localVisualGatePassed = output.frames.every(f => f.localVisualGatePassed);
    await fs.writeFile(`${directory}/${suite}-comparison.json`, JSON.stringify(output, null, 2) + '\n');
    console.log(JSON.stringify(output.frames.map(f => ({ name: f.name, ssim: f.ssim, changed: f.changedRatio, scroll: f.scrollError, geometryFailures: f.geometry.filter(g => !g.passed).map(g => ({ selector: g.selector, counts: [g.sourceCount, g.targetCount], max: Math.max(...g.items.map(i => i.maxError || 0)) })), passed: f.localVisualGatePassed })), null, 2));
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
