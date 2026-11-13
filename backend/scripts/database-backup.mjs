import {spawn} from "node:child_process";

const args = process.argv.slice(2);
const mode = args.shift();
const help = `用法
  npm run db:backups
  npm run db:restore -- --snapshot latest
  npm run db:restore -- --target-time 2026-11-13T11:50:00+08:00
  npm run db:restore -- --activate 恢复编号

恢复默认创建独立数据库实例，输出恢复编号。--activate 将该实例切换为线上数据库。
目标服务器可通过 ONEFOLIO_SSH_HOST 设置，默认43.142.59.122。`;
if (args.includes("--help")) {
  console.log(help);
  process.exit(0);
}
if (!["list", "restore"].includes(mode)) throw new Error(help);
const allowed = new Set(["--snapshot", "--target-time", "--activate"]);
const seen = new Set();
for (let i = 0; i < args.length; i += 2) {
  if (!allowed.has(args[i]) || seen.has(args[i]) || !args[i + 1] || args[i + 1].startsWith("--")) throw new Error(help);
  seen.add(args[i]);
}
if (mode === "list" && args.length || seen.has("--activate") && seen.size !== 1) throw new Error(help);
const host = process.env.ONEFOLIO_SSH_HOST || "43.142.59.122";
if (!/^[a-zA-Z0-9_.@-]+$/.test(host) || host.startsWith("-")) throw new Error("服务器地址无效");
const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
const remoteArgs = mode === "list" ? ["--list"] : args;
const command = "sudo -n python3 /opt/onefolio/deploy/data-platform/restore-from-cos.py " + remoteArgs.map(quote).join(" ");
const child = spawn("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=10", host, command], {stdio: "inherit"});
child.on("error", error => {console.error(error.message); process.exitCode = 1;});
child.on("exit", code => {process.exitCode = code ?? 1;});
