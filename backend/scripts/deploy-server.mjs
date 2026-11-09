import {execFile} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const backend = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const host = "43.142.59.122", remoteRoot = "/opt/onefolio";
const args = process.argv.slice(2), mode = args[0] || "--deploy";
if (args.length > 1 || !["--deploy", "--check", "--dry-run", "--help"].includes(mode)) {
  console.error("用法：npm run deploy:server -- [--check|--dry-run]");
  process.exit(1);
}
if (mode === "--help") {
  console.log("双实例滚动部署至43.142.59.122。--check检查线上状态，--dry-run预览部署计划。发布前递增backend版本并更新CHANGELOG.md。");
  process.exit(0);
}

const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
const rollout = await readFile(resolve(backend, "deploy/rollout.sh"));
const manifest = JSON.parse(await readFile(resolve(backend, "package.json"), "utf8"));
const version = manifest.version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("后端版本必须为三段数字版本号");
const sshArgs = ["-o", "BatchMode=yes", "-o", "ConnectTimeout=10", host];
let logPath;

async function run(command, parameters, input) {
  return new Promise((accept, reject) => {
    const child = execFile(command, parameters, {cwd: backend, maxBuffer: 20 * 1024 ** 2,
      env: {...process.env, COPYFILE_DISABLE: "1"}}, async (error, stdout, stderr) => {
      try {
        if (logPath) await writeFile(logPath, stdout + stderr, {flag: "a", mode: 0o600});
        if (error) reject(new Error(`${command}执行失败，退出状态${error.code ?? error.signal}。${logPath ? `详见${logPath}` : stderr.trim()}`));
        else accept(stdout.trim());
      } catch (failure) {reject(failure);}
    });
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}
const remote = (parameters, input = rollout) => run("ssh", [...sshArgs,
  "sudo -n bash -s -- " + parameters.map(quote).join(" ")], input);

try {
  console.log("检查服务器、两个API实例和Nginx入口……");
  const state = JSON.parse(await remote(["--check", remoteRoot]));
  console.log(`线上版本${state.version}，两个实例及入口健康。本地版本${version}。`);
  if (mode === "--check") process.exit(0);
  if (mode === "--dry-run") {
    console.log("部署步骤：类型检查和测试 → 构建包传输 → 服务器加锁与备份 → 构建镜像 → 逐实例更新和入口检查 → 失败逐实例回滚。");
    console.log(version === state.version ? "当前版本已在线上，正式部署前请递增backend版本。" : `计划从${state.version}更新至${version}。`);
    process.exit(0);
  }
  const newer = version.localeCompare(state.version, undefined, {numeric: true}) > 0;
  if (!newer) throw new Error("发布版本必须高于线上版本，请先递增backend/package.json和锁文件版本并更新CHANGELOG.md");
  const lock = JSON.parse(await readFile(resolve(backend, "package-lock.json"), "utf8"));
  if (lock.version !== version || lock.packages[""].version !== version) throw new Error("package-lock.json版本与package.json不一致");

  const output = resolve(backend, ".tmp/deploy-server", new Date().toISOString().replaceAll(/[:.]/g, "-"));
  await mkdir(output, {recursive: true, mode: 0o700});
  logPath = resolve(output, "deploy.log");
  console.log(`运行类型检查和后端测试，日志写入${logPath}`);
  await run("npm", ["run", "check"]);
  await run("npm", ["test"]);
  const checksum = createHash("sha256").update(await readFile(resolve(backend, ".tmp/node/server.mjs"))).digest("hex");
  const archive = resolve(output, "server.tar");
  await run("tar", ["-cf", archive, "Dockerfile", ".dockerignore", "package.json", "package-lock.json", ".tmp/node/server.mjs", ".tmp/node/server.mjs.map"]);
  const staging = await run("ssh", [...sshArgs, "mktemp -d /tmp/onefolio-deploy.XXXXXXXX"]);
  if (!/^\/tmp\/onefolio-deploy\.[A-Za-z0-9]+$/.test(staging)) throw new Error("服务器临时目录无效");
  try {
    await run("ssh", [...sshArgs, `tar -xf - -C ${quote(staging)}`], await readFile(archive));
    console.log("开始滚动更新，服务器将逐实例检查并在失败时回滚……");
    const result = await remote(["--apply", remoteRoot, staging, version, state.version, checksum]);
    console.log(result);
    await writeFile(resolve(output, "result.json"), JSON.stringify({version, previousVersion: state.version, checksum, completedAt: new Date().toISOString()}, null, 2), {mode: 0o600});
  } finally {
    await run("ssh", [...sshArgs, `rm -rf -- ${quote(staging)}`]).catch(() => console.error(`临时部署包清理失败，目录${staging}`));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
