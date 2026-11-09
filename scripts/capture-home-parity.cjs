const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const automator = require('../backend/.tmp/weapp-automation/node_modules/miniprogram-automator');
const { readArrowPoses, matchArrowPoses } = require('./home-arrow-pose.cjs');
const directory = 'evidence/visual-reference/2026-11-05';
const suite = process.env.HOME_CAPTURE_SUITE || 'home-current';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const wait = async (check, message) => { for (let i = 0; i < 100; i++) {
    if (await check())
        return;
    await new Promise(resolve => setTimeout(resolve, 100));
} throw Error(message); };
async function capture(kind) {
    const restored = kind === 'restored', ids = (process.env.HOME_TEMPLATE_IDS || '8,10').split(',').map(Number);
    const pairedSource = !restored ? JSON.parse(await fs.readFile(`${directory}/${suite}-restored-capture.json`)) : null;
    const previousCapture = !restored && process.env.HOME_CAPTURE_RESUME === '1' ? JSON.parse(await fs.readFile(`${directory}/${suite}-migrated-capture.json`)) : null;
    const index = JSON.parse(await fs.readFile('evidence/visual-reference/template-cases-index.json'));
    const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9422' });
    const result = { capturedAt: new Date().toISOString(), referenceType: restored ? 'independent-restored-home-public-snapshots' : 'taro-public-home-local-api', dataOrigin: process.env.HOME_CASE_ORIGIN || 'captured-public-snapshots', productionCompared: false, wholeAppAccepted: false, nativeMocksUsed: false, screenshots: [], geometry: {}, observations: [], exceptions: [], passed: false };
    const attemptDirectory = `${directory}/${suite}-frame-attempts/${result.capturedAt.replace(/[:.]/g, '-')}-${kind}`;
    const exception = e => result.exceptions.push({ message: String(e.message || e.text || '运行异常').replace(/https?:\/\/\S+/g, '[url]') });
    mp.on('exception', exception);
    let originalSession;
    try {
        if (!restored) {
            originalSession = await mp.evaluate(() => wx.getStorageSync('yingji.session') || null);
            await mp.evaluate(() => { wx.removeStorageSync('yingji.session'); return true; });
            result.viewer = 'public-nonmerchant';
        }
        for (const id of ids) {
            if (previousCapture?.metadata?.some(m => m.template === id) && !(process.env.HOME_CAPTURE_REDO || '').split(',').map(Number).includes(id)) {
                const names = ['top', 'middle', 'bottom'].map(p => `template-${id}-${p}`);
                const frames = previousCapture.screenshots.filter(f => names.includes(f.name));
                assert.equal(frames.length, 3);
                for (const frame of frames) {
                    assert.equal(sha(await fs.readFile(frame.file)), frame.sha256);
                    result.screenshots.push(frame);
                    result.geometry[frame.name] = previousCapture.geometry[frame.name];
                }
                result.observations.push(...previousCapture.observations.filter(v => names.includes(v.name)));
                result.metadata = (result.metadata || []).concat(previousCapture.metadata.filter(v => v.template === id));
                result.frameAttempts = (result.frameAttempts || []).concat((previousCapture.frameAttempts || []).filter(v => names.includes(v.name)));
                result.resumedTemplates = (result.resumedTemplates || []).concat(id);
                console.log(kind, 'resumed', id);
                continue;
            }
            const entry = index.cases.find(item => item.expectedTemplateId === id), home = await (await fetch(`http://127.0.0.1:8787/v1/public/homes/reference-${id}`)).json();
            assert.equal(home.templateId, id);
            assert.equal(home.coverVideo || '', '', '本轮静态配对不以暂停请求替代视频同帧验证');
            const page = await mp.reLaunch(restored ? `/pages/tab-page/pageIndex?userId=${entry.userId}` : `/pages/portfolio/index?home=reference-${id}`);
            await page.waitFor(1800);
            let root;
            if (restored) {
                const candidates = await page.$$('.data-v-74c5813f');
                result.sourceRootCandidates = (result.sourceRootCandidates || []).concat({ template: id, tags: candidates.map(item => item.tagName) });
                root = candidates.find(item => item.tagName === `module-index${[3, 4].includes(id) ? 3 : id}`);
                if (!root) {
                    const sourceIds = { 1: 3, 2: 1, 3: 2, 4: 2, 5: 0, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8 };
                    root = await page.$(`[u-i="74c5813f-${sourceIds[id]}"]`);
                }
                assert(root, `原始模板${id}未找到独立组件宿主`);
            }
            else
                root = await page.$(`.theme-${id}`);
            assert(root, `模板${id}未挂载`);
            const prefix = restored ? '.data-v-74c5813f >>> ' : `.theme-${id} `;
            const boxes = selectors => mp.evaluate(selectors => new Promise(resolve => { const q = wx.createSelectorQuery(); for (const selector of selectors)
                q.selectAll(selector).boundingClientRect(); q.exec(resolve); }), selectors.map(s => prefix + s));
            await wait(async () => (await boxes([id === 1 ? '.swiper' : '.contact']))[0].length > 0, '首页内容尚未渲染');
            const scroll = id === 8 ? await root.$('.content') : null;
            if (scroll)
                assert.equal(typeof scroll.scrollTo, 'function', '未定位到真实滚动容器');
            const swiper = id === 9 ? null : await root.$(id === 10 ? '.m-swiper' : '.swiper');
            if (id === 9)
                assert.equal((await root.$$('.swiper')).length, 0, '观雪原版没有封面轮播');
            else
                assert(swiper && typeof swiper.swipeTo === 'function', '未定位到真实原生轮播');
            const count = swiper ? home.covers.length : 0;
            const hasMovingArrow = [5, 9].includes(id);
            assert.equal((await root.$$('.swiper-item')).length, count, '原生轮播子项数量与输入不一致');
            for (const [position, top] of [['top', 0], ['middle', 650], ['bottom', 100000]]) {
                if (scroll)
                    await scroll.scrollTo(0, top);
                else
                    await mp.pageScrollTo(top);
                if (position === 'bottom') {
                    await page.waitFor(500);
                    if (scroll)
                        await scroll.scrollTo(0, top);
                    else
                        await mp.pageScrollTo(top);
                }
                await page.waitFor(700);
                let bottomExtentBeforeAlignment, alignmentScrollTop;
                if (position === 'bottom') {
                    bottomExtentBeforeAlignment = scroll ? Number(await scroll.property('scrollTop')) : await mp.evaluate(() => new Promise(resolve => wx.createSelectorQuery().selectViewport().scrollOffset(value => resolve(value.scrollTop)).exec()));
                    const previous = pairedSource?.observations.find(v => v.name === `template-${id}-${position}`);
                    if (previous) {
                        alignmentScrollTop = previous.nativeScrollTop;
                        if (scroll)
                            await scroll.scrollTo(0, alignmentScrollTop);
                        else
                            await mp.pageScrollTo(alignmentScrollTop);
                        await page.waitFor(400);
                    }
                }
                if (id === 5 && position !== 'top') {
                    const finalTop = position === 'bottom' ? alignmentScrollTop ?? bottomExtentBeforeAlignment : top;
                    await mp.pageScrollTo(Math.max(0, finalTop - 20));
                    await page.waitFor(100);
                    await mp.pageScrollTo(finalTop);
                    await page.waitFor(400);
                    result.floatingEntryStatePreparation = '模板5中部与底部采用真实向上20 CSS px再向下20 CSS px滚动，等待400ms，统一最后滚动方向；不修改组件状态';
                }
                const name = `template-${id}-${position}`, file = `${directory}/${suite}-${kind}-${name}.png`;
                const aligned = rows => Boolean(rows[0][0] && rows[1][0]) && Math.abs(rows[0][0].left - rows[1][0].left) <= 1 && Math.abs(rows[0][0].width - rows[1][0].width) <= 1;
                let current, after, alignmentBefore, alignmentAfter, stable = false, visibleArrowPoses, arrowPoseMatch;
                const attempts = [];
                for (let attempt = 0; attempt < 24 && !stable; attempt++) {
                    if (attempt)
                        await page.waitFor(173 * attempt);
                    // 使用真实原生切换，先离开首帧再返回，避免 current 已为 0 时不重置轮播计时。
                    if (swiper) {
                        if (count > 1) {
                            await swiper.swipeTo(1);
                            await page.waitFor(Number(await swiper.property('duration') || 500) + 50);
                        }
                        await swiper.swipeTo(0);
                        await page.waitFor(Number(await swiper.property('duration') || 500) + 50);
                        current = Number(await swiper.property('current'));
                        alignmentBefore = await boxes([id === 10 ? '.m-swiper' : '.swiper', '.swiper-item']);
                        if (current !== 0 || !aligned(alignmentBefore)) {
                            attempts.push({ attempt, before: current, beforeAligned: aligned(alignmentBefore), captured: false });
                            continue;
                        }
                    }
                    else {
                        current = null;
                        alignmentBefore = [];
                    }
                    let capturedFile = file;
                    if (hasMovingArrow) {
                        await fs.mkdir(attemptDirectory, { recursive: true });
                        capturedFile = `${attemptDirectory}/${name}-${attempt}.png`;
                    }
                    await mp.screenshot({ path: capturedFile });
                    if (swiper) {
                        after = Number(await swiper.property('current'));
                        alignmentAfter = await boxes([id === 10 ? '.m-swiper' : '.swiper', '.swiper-item']);
                    }
                    else {
                        after = null;
                        alignmentAfter = [];
                    }
                    stable = !swiper || after === 0 && aligned(alignmentAfter);
                    if (hasMovingArrow) {
                        const wrappers = (await boxes(['.enter-mul-wrap']))[0];
                        const windowWidth = await mp.evaluate(() => wx.getWindowInfo().windowWidth);
                        visibleArrowPoses = await readArrowPoses(capturedFile, wrappers, windowWidth);
                        if (restored) {
                            stable = stable && visibleArrowPoses.every(pose => pose.detected && pose.bounds.left <= pose.wrapper.left - 3);
                            result.arrowCapturePolicy = '保留原生CSS动画，参考截图采集箭头左端画面，深色像素左边界≤容器左边界减3 CSS px';
                        }
                        else {
                            const previous = pairedSource.observations.find(item => item.name === name);
                            arrowPoseMatch = matchArrowPoses(previous.visibleArrowPoses, visibleArrowPoses);
                            stable = stable && arrowPoseMatch.passed;
                        }
                    }
                    attempts.push({ attempt, before: current, after, beforeAligned: swiper ? true : null, afterAligned: swiper ? aligned(alignmentAfter) : null, visibleArrowPoses, arrowPoseMatch, screenshot: hasMovingArrow ? { file: capturedFile, sha256: sha(await fs.readFile(capturedFile)) } : undefined, captured: true, accepted: stable });
                    if (stable && capturedFile !== file)
                        await fs.copyFile(capturedFile, file);
                }
                result.frameAttempts = (result.frameAttempts || []).concat({ name, attempts });
                assert(stable, `${name} 未能确认轮播首帧或可见箭头画面一致`);
                result.screenshots.push({ name, file, sha256: sha(await fs.readFile(file)) });
                const selectors = ['.module8-header', '.swiper', '.swiper-content', '.swiper-wrapper', '.p-main', '.info', '.expore-btn', '.classify-list', '.classify-item', '.work-list', '.work-item', '.list-wrap', '.combo-item', '.about-userinfo', '.userinfo-content', '.contact', '.contact-wrap', '.contact-item', '.socials', '.toshow', '.toshow-txt', '.toshow-label', '.placeholder'];
                if (id === 9)
                    selectors.push('.work-title', '.combo-title', '.more', '.enter-mul-wrap');
                const rows = await boxes(selectors);
                result.geometry[name] = {};
                for (const [i, selector] of selectors.entries())
                    if (rows[i].length)
                        result.geometry[name][selector] = rows[i].map(b => ({ size: { width: b.width, height: b.height }, offset: { left: b.left, top: b.top } }));
                if (id === 9) {
                    const headerSelector = restored ? '.m-header .title' : '.brand-header .brand-title';
                    const header = (await boxes([headerSelector]))[0];
                    assert.equal(header.length, 1, '观雪页头标题须独立测量');
                    result.geometry[name]['.header-title'] = header.map(b => ({ size: { width: b.width, height: b.height }, offset: { left: b.left, top: b.top } }));
                    result.geometryAliases = { '.header-title': { source: '.m-header .title', target: '.brand-header .brand-title' } };
                }
                if (id === 5) {
                    const personal = await mp.evaluate(() => new Promise(resolve => wx.createSelectorQuery().selectAll('.like-icon').boundingClientRect(resolve).exec()));
                    assert.equal(personal.length, 1, '初见公开案例应只有一个个人入口');
                    result.geometry[name]['.floating-personal'] = personal.map(b => ({size: {width: b.width, height: b.height}, offset: {left: b.left, top: b.top}}));
                }
                result.observations.push({ name, template: id, route: page.path, requestedScrollTop: top, bottomExtentBeforeAlignment, alignmentScrollTop, nativeScrollTop: scroll ? Number(await scroll.property('scrollTop')) : await mp.evaluate(() => new Promise(resolve => wx.createSelectorQuery().selectViewport().scrollOffset(value => resolve(value.scrollTop)).exec())), coverCount: count, carouselPresent: Boolean(swiper), swiperBefore: current, swiperAfter: after, alignmentBefore: alignmentBefore.map(rows => rows.slice(0, 2)), alignmentAfter: alignmentAfter.map(rows => rows.slice(0, 2)), sameAnimationFrameVerified: !swiper || aligned(alignmentBefore) && aligned(alignmentAfter) && Number(current) === 0 && Number(after) === 0, visibleArrowPoses, arrowPoseMatch, originalPublicUserId: entry.userId });
                console.log(kind, name);
            }
            const metadata = await mp.evaluate(() => { const p = getCurrentPages().slice(-1)[0]; return { share: p.onShareAppMessage({ from: 'button' }), timeline: p.onShareTimeline(), favorite: p.onAddToFavorites() }; });
            result.metadata = (result.metadata || []).concat({ template: id, homeId: restored ? String(entry.userId) : home.id, values: metadata, actualMessageSent: false });
        }
        if (restored) {
            result.apiRequests = await mp.evaluate(() => wx.__homeBaselineRequests || []);
            assert(!result.apiRequests.some(item => !item.matched), '还原基准存在未提供的接口快照');
        }
        assert.equal(result.exceptions.length, 0);
        result.passed = true;
    }
    catch (error) {
        result.failure = error.message;
        throw error;
    }
    finally {
        if (!restored && originalSession !== undefined) {
            await mp.evaluate(value => { if (value)
                wx.setStorageSync('yingji.session', value);
            else
                wx.removeStorageSync('yingji.session'); return true; }, originalSession);
            result.originalSessionRestored = true;
        }
        mp.removeListener('exception', exception);
        await fs.writeFile(`${directory}/${suite}-${kind}-capture.json`, JSON.stringify(result, null, 2) + '\n');
        await mp.disconnect();
    }
    console.log({ kind, frames: result.screenshots.length, passed: result.passed });
}
module.exports = { capture };
if (require.main === module)
    capture(process.argv[2] || 'migrated').catch(error => { console.error(error.stack); process.exitCode = 1; });
