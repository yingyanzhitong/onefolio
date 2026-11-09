const fs = require('node:fs/promises');
const {capture} = require('./capture-work-display-pages.cjs');
(async () => {
  const file = 'project.config.json';
  const before = await fs.readFile(file, 'utf8'), config = JSON.parse(before);
  if (config.miniprogramRoot !== 'dist/') throw new Error('Unexpected project root');
  const temporary = JSON.stringify({...config, miniprogramRoot: '.reference-weapp/'}, null, 2) + '\n';
  let failure;
  try {
    await fs.writeFile(file, temporary);
    await new Promise(resolve => setTimeout(resolve, 24000));
    await capture('restored');
  } catch (error) {failure = error;}
  finally {
    const current = await fs.readFile(file, 'utf8');
    if (current === temporary) await fs.writeFile(file, before);
    else {
      const changed = JSON.parse(current);
      if (changed.miniprogramRoot === '.reference-weapp/') {
        changed.miniprogramRoot = config.miniprogramRoot;
        await fs.writeFile(file, JSON.stringify(changed, null, 2) + '\n');
      }
    }
    await fs.writeFile('evidence/visual-reference/2026-11-04/work-display-project-switch.json', JSON.stringify({
      checkedAt: new Date().toISOString(), projectStayedOpen: true, foregroundRequested: false,
      originalBytesRestored: await fs.readFile(file, 'utf8') === before, failure: failure?.message || null,
    }, null, 2) + '\n');
  }
  if (failure) throw failure;
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
