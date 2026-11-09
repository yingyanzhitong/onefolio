// 在现有后台项目中临时切换只读基准，结束后恢复项目配置。
const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const {capture} = require("./capture-template-picker.cjs");
const configuration = "project.config.json";
const directory = "evidence/visual-reference/2026-11-04";

(async () => {
  const before = await fs.readFile(configuration, "utf8");
  const original = JSON.parse(before);
  if (original.miniprogramRoot !== "dist/") throw new Error("Unexpected project root, refusing to replace configuration");
  const temporary = JSON.stringify({...original, miniprogramRoot: ".reference-weapp/"}, null, 2) + "\n";
  await fs.writeFile("backend/.tmp/template-picker-project-config.before.json", before, {mode: 0o600});
  let failure;
  try {
    await fs.writeFile(configuration, temporary);
    await new Promise(resolve => setTimeout(resolve, 12000));
    await capture("restored");
  } catch (error) {
    failure = error;
  } finally {
    const current = await fs.readFile(configuration, "utf8");
    if (current === temporary) await fs.writeFile(configuration, before);
    else {
      const changed = JSON.parse(current);
      if (changed.miniprogramRoot === ".reference-weapp/") {
        changed.miniprogramRoot = original.miniprogramRoot;
        await fs.writeFile(configuration, JSON.stringify(changed, null, 2) + "\n");
      }
    }
    const after = await fs.readFile(configuration, "utf8");
    await fs.writeFile(`${directory}/template-picker-project-switch.json`, JSON.stringify({
      checkedAt: new Date().toISOString(), projectStayedOpen: true, foregroundRequested: false,
      baseline: ".reference-weapp/", restoredRoot: JSON.parse(after).miniprogramRoot,
      originalBytesRestored: before === after,
      beforeSHA256: createHash("sha256").update(before).digest("hex"),
      afterSHA256: createHash("sha256").update(after).digest("hex"),
      failure: failure?.message || null,
    }, null, 2) + "\n");
  }
  if (failure) throw failure;
})().catch(error => {console.error(error.stack); process.exitCode = 1;});
