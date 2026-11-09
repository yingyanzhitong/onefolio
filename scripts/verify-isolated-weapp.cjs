// Build an isolated source copy without replacing the running simulator's dist.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const cp = require("node:child_process");
const root = path.resolve(__dirname, "..");
const inputs = ["src", "config", "package.json", "babel.config.js", "tsconfig.json", "project.config.json"];
function digest(base, files) {
  const hash = crypto.createHash("sha256");
  function walk(file) {
    const full = path.join(base, file);
    if (fs.statSync(full).isDirectory()) for (const name of fs.readdirSync(full).sort()) walk(path.join(file, name));
    else hash.update(file).update(fs.readFileSync(full));
  }
  files.forEach(walk);
  return hash.digest("hex");
}
const targetBefore = digest(root, ["dist"]);
const temp = fs.mkdtempSync(path.join(root, "backend/.tmp/isolated-weapp-"));
for (const file of inputs) fs.cpSync(path.join(root, file), path.join(temp, file), {recursive: true});
fs.symlinkSync(path.join(root, "node_modules"), path.join(temp, "node_modules"), "dir");
fs.mkdirSync(path.join(temp, "scripts"));
fs.copyFileSync(path.join(root, "scripts/verify-weapp.py"), path.join(temp, "scripts/verify-weapp.py"));
fs.mkdirSync(path.join(temp, "evidence/taro-migration"), {recursive: true});
const log = "evidence/visual-reference/isolated-weapp-build.log";
const fd = fs.openSync(path.join(root, log), "w");
const typechecked = cp.spawnSync(process.execPath, [path.join(root, "node_modules/typescript/bin/tsc"), "--noEmit"], {cwd: temp, stdio: ["ignore", fd, fd]});
let built, verified;
if (typechecked.status === 0) built = cp.spawnSync(process.execPath, [path.join(root, "node_modules/.bin/taro"), "build", "--type", "weapp"], {cwd: temp, env: {...process.env, TARO_APP_API_BASE_URL: "http://127.0.0.1:8787"}, stdio: ["ignore", fd, fd]});
if (built?.status === 0) verified = cp.spawnSync("python3", [path.join(temp, "scripts/verify-weapp.py")], {cwd: temp, stdio: ["ignore", fd, fd]});
fs.closeSync(fd);
const compilation = verified?.status === 0 ? JSON.parse(fs.readFileSync(path.join(temp, "evidence/taro-migration/verification.json"), "utf8")) : null;
const result = {
  checkedAt: new Date().toISOString(), mode: "isolated-copy-build-only", projectRoot: root,
  isolatedRoot: path.relative(root, temp), targetDistUnchanged: targetBefore === digest(root, ["dist"]),
  typecheckExitCode: typechecked.status, buildExitCode: built?.status, compilerExitCode: verified?.status,
  compiledBytes: compilation?.totalBytes, pages: compilation?.pages,
  sourceRuntimeVerified: false, realCOSWechatUploadVerified: false, log,
  cssOrderWarnings: /Conflicting order/.test(fs.readFileSync(path.join(root, log), "utf8")),
  sourceInputsSHA256: digest(root, inputs), isolatedInputsSHA256: digest(temp, inputs),
};
result.sourceInputsMatchIsolatedBuild = result.sourceInputsSHA256 === result.isolatedInputsSHA256;
fs.writeFileSync(path.join(root, "evidence/visual-reference/isolated-build-validation.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
if (typechecked.status !== 0 || built?.status !== 0 || verified?.status !== 0 || !result.targetDistUnchanged || !result.sourceInputsMatchIsolatedBuild || result.cssOrderWarnings) process.exitCode = 1;
