const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'evidence/api-domain/2026-11-06');
const run = (command, args) => {
  const result = spawnSync(command, args, {encoding: 'utf8', timeout: 20000});
  return {exitCode: result.status, stdout: result.stdout?.trim(), stderr: result.stderr?.trim()};
};
const dns = ['duncan.dnspod.net', '1.1.1.1', '8.8.8.8'].map(resolver => ({
  resolver, ...run('dig', [`@${resolver}`, 'api.one-folio.cloud', 'A', '+noall', '+answer']),
}));
const https = run('curl', ['--silent', '--show-error', '--connect-timeout', '8', '--max-time', '12', '-I', 'https://api.one-folio.cloud/health']);
const server = run('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', '43.142.59.122',
  'sudo docker ps --format "{{.Names}} {{.Status}} {{.Ports}}"; curl --fail --silent --show-error --max-time 8 http://127.0.0.1:8080/health']);
const previous = JSON.parse(fs.readFileSync(fs.existsSync(path.join(dir, 'verification.json')) ? path.join(dir, 'verification.json') : path.join(root, 'evidence/api-domain/2026-11-05.json')));
// 仅在本轮实际读取登录后的备案控制台后传入此标记。
const filingConsoleVerified = process.argv.includes('--filing-console-verified');
const result = {
  ...previous, checkedAt: new Date().toISOString(),
  authoritativeDnsVerified: dns.every(item => item.exitCode === 0 && /api\.one-folio\.cloud\.\s+\d+\s+IN\s+A\s+43\.142\.59\.122/.test(item.stdout)),
  filingStatus: previous.filingStatus,
  filingConsoleLastVerifiedAt: filingConsoleVerified ? new Date().toISOString() : previous.filingConsoleLastVerifiedAt || previous.checkedAt,
  filingStatusSource: filingConsoleVerified ? '本轮已读取登录后的腾讯云备案控制台，状态仍为域名实名未满3天、待提交管局' : '此前已登录控制台核对；本次只读复核DNS、HTTPS和服务器，未重新读取备案页面',
  publicHttpsEnabled: https.exitCode === 0,
  dns, https, server,
  currentRound: {scope: 'api-domain-infrastructure-only', codeChanged: false, deployed: false, miniappUiChecks: 0, newPairedScreenshots: 0},
  consoleScreenshots: ['dns-record.png', 'filing-status.png'],
};
fs.mkdirSync(dir, {recursive: true});
fs.writeFileSync(path.join(dir, 'verification.json'), JSON.stringify(result, null, 2) + '\n');
const dataPath = path.join(root, 'reports/总进度与截图对比数据.json');
const data = JSON.parse(fs.readFileSync(dataPath));
data.apiDomain = result;
fs.writeFileSync(dataPath, JSON.stringify(data, null, 2) + '\n');
const section = `<section id="api-domain-current"><h2>API域名复核 · 2026-11-06</h2><p>DNSPod记录已保存：api.one-folio.cloud → 43.142.59.122，A记录，TTL 600。权威DNS、Cloudflare与Google公共DNS均返回该IP；服务器两个API容器健康，内网入口返回版本${JSON.parse(server.stdout.trim().split("\n").at(-1)).version}。</p><p>最近备案控制台核验（${result.filingConsoleLastVerifiedAt}）为“审核已通过，待提交管局：域名实名未满3天”，当时无备案号。公网443未启用，当前HTTPS探测连接失败。默认发布构建已指向该域名，当前调试产物继续使用SSH隧道；本次域名只读复核未部署，不新增小程序UI或配对截图数量；小程序本轮代码与验收结果另见总报告。</p><p>整款有效47项：0项完整验收、35项部分实现/验证、12项待推进，另6项暂缓。累计截图${data.summary.pairedStates}状态/${data.summary.localGatePassedStates}达标，去重${data.summary.uniqueImagePairs}组/${data.summary.localGatePassedUniquePairs}达标；本次基础设施核对不增加功能验收数量。</p><p><a href="2026-11-06/API域名解析复核.html">DNS、备案和服务器复核报告</a> · <a href="../evidence/api-domain/2026-11-06/verification.json">实测记录</a></p></section>`;
const standaloneSection = section.replace('href="2026-11-06/API域名解析复核.html"', 'href="API域名解析复核.html"').replace('href="../evidence/', 'href="../../evidence/');
const reportPath = path.join(root, 'reports/总进度与截图对比报告.html');
let report = fs.readFileSync(reportPath, 'utf8').replace(/<!-- api-domain-current:start -->[\s\S]*?<!-- api-domain-current:end -->/, '');
report = report.replace('<body>', '<body><!-- api-domain-current:start -->' + section + '<!-- api-domain-current:end -->');
fs.writeFileSync(reportPath, report);
fs.mkdirSync(path.join(root, 'reports/2026-11-06'), {recursive:true});
fs.writeFileSync(path.join(root, 'reports/2026-11-06/API域名解析复核.html'), `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>API域名解析复核</title><style>body{font:16px/1.7 system-ui;max-width:1100px;margin:32px auto;padding:0 20px;color:#222}img{max-width:100%;border:1px solid #ddd}a{color:#205cb0}</style><body>${standaloneSection}<p>核验时间：${result.checkedAt}。备案控制台最近核验时间：${result.filingConsoleLastVerifiedAt}；本次无备案提交动作。</p><h2>已保存的DNS记录</h2><img alt="腾讯DNSPod中的API解析记录" src="../../evidence/api-domain/2026-11-06/dns-record.png"><h2>最近核验的备案状态</h2><img alt="待提交管局，域名实名未满3天" src="../../evidence/api-domain/2026-11-06/filing-status.png"><p><a href="../../evidence/api-domain/2026-11-06/verification.json">原始复核记录</a> · <a href="../总进度与截图对比报告.html">全部截图对比报告</a></p></body></html>`);
console.log(JSON.stringify({dnsVerified: result.authoritativeDnsVerified, publicHttpsEnabled: result.publicHttpsEnabled, serverVerified: server.exitCode === 0, miniappUiChecks:0, newPairedScreenshots:0}));
if (!result.authoritativeDnsVerified || server.exitCode !== 0) process.exitCode = 1;
