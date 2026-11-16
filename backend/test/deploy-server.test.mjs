import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp, mkdir, readFile, readdir, stat, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {promisify} from 'node:util';

const execute = promisify(execFile);
const rollout = resolve('deploy/rollout.sh');
const digest = value => createHash('sha256').update(value).digest('hex');

async function fixture(t, failure) {
  const root = await mkdtemp(resolve(tmpdir(), 'onefolio-rollout-test-'));
  const staging = await mkdtemp('/tmp/onefolio-deploy.test-');
  t.after(() => Promise.all([rm(root, {recursive:true, force:true}), rm(staging, {recursive:true, force:true})]));
  await Promise.all(['deploy','.tmp/node','bin','scripts','migrations-postgres'].map(path => mkdir(resolve(root,path), {recursive:true})));
  await Promise.all(['.tmp/node','scripts','migrations-postgres'].map(path=>mkdir(resolve(staging,path),{recursive:true})));
  for(const file of ['scripts/migrate-postgres.mjs','migrations-postgres/0001.sql']){await writeFile(resolve(root,file),'old');await writeFile(resolve(staging,file),'new');}
  await writeFile(resolve(root,'deploy/compose.yaml'), 'name: fixture\n');
  await writeFile(resolve(root,'deploy/.env.server'), 'API_VERSION=1.0.0\nPRIVATE_KEY=local-test-only\nDATA_BACKEND=postgresql\nAPI_IMAGE=sha256:0000000000000000000000000000000000000000000000000000000000000000\n', {mode:0o600});
  for (const file of ['Dockerfile','.dockerignore','package-lock.json','.tmp/node/server.mjs.map']) {
    await writeFile(resolve(root,file), 'old');
    await writeFile(resolve(staging,file), 'new');
  }
  await writeFile(resolve(root,'package.json'), JSON.stringify({version:'1.0.0'}));
  await writeFile(resolve(staging,'package.json'), JSON.stringify({version:'1.0.1'}));
  await writeFile(resolve(root,'.tmp/node/server.mjs'), 'old server');
  await writeFile(resolve(staging,'.tmp/node/server.mjs'), 'new server');
  const statePath = resolve(root,'state.json');
  await writeFile(statePath, JSON.stringify({instances:{'api-1':'1.0.0','api-2':'1.0.0'}, images:{'1.0.0':digest('old server')}, updates:[], failure}));
  await writeFile(resolve(root,'bin/docker'), `#!/usr/bin/env node
const fs=require('node:fs'),crypto=require('node:crypto');
const path=process.env.DEPLOY_FIXTURE_STATE,args=process.argv.slice(2),state=JSON.parse(fs.readFileSync(path));
function save(){fs.writeFileSync(path+'.next',JSON.stringify(state));fs.renameSync(path+'.next',path);}
if(args[0]==='compose'){
 const command=args[5];
 if(command==='config')process.exit(0);
 const service=args.at(-1);
 if(command==='ps'){console.log(service);process.exit(0);}
 if(command==='stop')process.exit(0);
 if(command==='up'){
  const version=fs.readFileSync('.env.server','utf8').match(/^API_VERSION=(.+)$/m)[1];
  state.instances[service]=version;state.updates.push(service+':'+version);save();
  if(state.failure==='compose-api-2'&&service==='api-2'&&version==='1.0.1')process.exit(1);
  process.exit(0);
 }
}
if(args[0]==='run')process.exit(0);
if(args[0]==='image'&&args[1]==='inspect'){if(args.includes('--format'))console.log('sha256:'+'1'.repeat(64));process.exit(state.images[args[2].split(':')[1]]?0:1);}
if(args[0]==='build'){
 const version=args[2].split(':')[1],source=fs.readFileSync(args[3]+'/.tmp/node/server.mjs');
 state.images[version]=crypto.createHash('sha256').update(source).digest('hex');save();process.exit(0);
}
if(args[0]==='exec'){
 const service=args[1],version=state.instances[service];
 if(args[2]==='sha256sum'){console.log(state.images[version]+'  /app/server.mjs');process.exit(0);}
 if(args[2]==='node'){
  if(state.failure==='health-api-1'&&service==='api-1'&&version==='1.0.1')process.exit(1);
  process.exit(version===args.at(-2)&&service===args.at(-1)?0:1);
 }
}
console.error('不支持的测试Docker调用',args);process.exit(2);
`, {mode:0o755});
  await writeFile(resolve(root,'bin/flock'), `#!/usr/bin/env python3
import fcntl, sys
try:
    fcntl.flock(int(sys.argv[-1]), fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    sys.exit(1)
`, {mode:0o755});
  let sequence=0;
  const server=createServer(async (_request,response) => {
    const state=JSON.parse(await readFile(statePath,'utf8'));
    const instance=sequence++%2?'api-2':'api-1';
    response.setHeader('content-type','application/json');
    response.end(JSON.stringify({version:state.instances[instance],instanceId:instance}));
  });
  await new Promise(accept=>server.listen(0,'127.0.0.1',accept));
  t.after(()=>new Promise(accept=>server.close(accept)));
  const env={...process.env, PATH:resolve(root,'bin')+':'+process.env.PATH, DEPLOY_FIXTURE_STATE:statePath,
    ONEFOLIO_DEPLOY_HEALTH_URL:`http://127.0.0.1:${server.address().port}/health`};
  const run = async (mode='--apply', expected='1.0.0') => {
    const args = mode==='--check'?[mode,root]:[mode,root,staging,'1.0.1',expected,digest('new server')];
    try {return {code:0,...await execute('bash',[rollout,...args],{env,timeout:20000})};}
    catch(error){return error;}
  };
  return {root,run,state:async()=>JSON.parse(await readFile(statePath,'utf8'))};
}

test('部署预检只读取状态，成功后逐实例更新并保留私有备份',async t=>{
  const f=await fixture(t);
  const checked=await f.run('--check');assert.equal(checked.code,0,checked.stderr);
  assert.equal(JSON.parse(checked.stdout).version,'1.0.0');assert.deepEqual((await f.state()).updates,[]);
  const result=await f.run();assert.equal(result.code,0,result.stderr);
  assert.deepEqual((await f.state()).updates,['api-1:1.0.1','api-2:1.0.1','worker:1.0.1']);
  assert.match(await readFile(resolve(f.root,'deploy/.env.server'),'utf8'),/^API_VERSION=1.0.1/m);
  assert.equal(await readFile(resolve(f.root,'.tmp/node/server.mjs'),'utf8'),'new server');
  const backups=resolve(f.root,'.tmp/deploy-backups'),[name]=await readdir(backups);
  assert.equal((await stat(resolve(backups,name))).mode&0o077,0);
  assert.match(await readFile(resolve(backups,name,'env.server'),'utf8'),/^API_VERSION=1.0.0/m);
  assert(!result.stdout.includes('local-test-only'));
});

for (const failure of ['health-api-1','compose-api-2']) test(`部署失败逐实例回滚，覆盖${failure}`,async t=>{
  const f=await fixture(t,failure),result=await f.run();
  assert.notEqual(result.code,0);assert.match(result.stderr,/已回滚至1.0.0/);
  const expected=failure==='health-api-1'
    ?['api-1:1.0.1','api-1:1.0.0','api-2:1.0.0','worker:1.0.0']
    :['api-1:1.0.1','api-2:1.0.1','api-2:1.0.0','api-1:1.0.0','worker:1.0.0'];
  assert.deepEqual((await f.state()).updates,expected);
  assert.equal(await readFile(resolve(f.root,'deploy/.env.server'),'utf8'),'API_VERSION=1.0.0\nPRIVATE_KEY=local-test-only\nDATA_BACKEND=postgresql\nAPI_IMAGE=sha256:0000000000000000000000000000000000000000000000000000000000000000\n');
  assert.equal(await readFile(resolve(f.root,'.tmp/node/server.mjs'),'utf8'),'old server');
});

test('线上版本在部署前变化时拒绝更新',async t=>{
  const f=await fixture(t),result=await f.run('--apply','0.9.9');
  assert.notEqual(result.code,0);assert.match(result.stderr,/线上版本已变化/);
  assert.deepEqual((await f.state()).updates,[]);
});

test('已有部署持有文件锁时拒绝第二次更新',async t=>{
  const f=await fixture(t);
  const holder=spawn('python3',['-u','-c',
    "import fcntl,sys,signal; f=open(sys.argv[1],'w'); fcntl.flock(f,fcntl.LOCK_EX); print('ready',flush=True); signal.pause()",
    resolve(f.root,'deploy/.rollout.lock')]);
  t.after(()=>holder.kill());
  await new Promise((accept,reject)=>{
    holder.stdout.once('data',accept);
    holder.once('error',reject);
    holder.once('exit',()=>reject(Error('测试锁进程提前退出')));
  });
  const result=await f.run();
  assert.notEqual(result.code,0);assert.match(result.stderr,/已有部署运行中/);
  assert.deepEqual((await f.state()).updates,[]);
});
