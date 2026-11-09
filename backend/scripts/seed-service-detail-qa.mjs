import {readFile,writeFile,chmod} from "node:fs/promises";
import {createHash,randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {Miniflare,convertV4MiniflareOptions} from "miniflare";

if(spawnSync("lsof",["-tiTCP:8787","-sTCP:LISTEN"]).status===0)throw new Error("请先停止8787服务，避免并发打开持久数据库");
const references=JSON.parse(await readFile('.tmp/reference-homes.json','utf8'));
const reference=references['reference-2'],base=reference.services[0];
const id='qa-service-detail-20261104';
const home={...reference,id,bookingEnabled:false,services:[base,
  {...base,id:'photo',name:'摄影参数验收',serviceParameters:{type:1,shootTime:'2小时',ypTotal:100,jxTotal:20,finishWay:'网盘交付',dressNumber:2,makeup:1}},
  {...base,id:'video',name:'摄像参数验收',serviceParameters:{type:2,shootTime:'4小时',takePosition:'双机位',timeTotal:5,finishWay:'网盘交付'}},
  {...base,id:'clothes',name:'礼服参数验收',serviceParameters:{type:3,brand:'验收品牌',choseManList:[0,4],choseWoManList:[0,5]}},
  {...base,id:'hidden',name:'隐藏套餐验收',published:false},
]};
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'.tmp/index.js',compatibilityDate:'2026-11-03',d1Databases:['DB'],resourcePersistencePath:'.wrangler/state/local-cos',bindings:{APP_ENV:'local-cos',DEFAULT_HOME_ID:'demo',COS_BUCKET:'',COS_REGION:'',CDN_BASE_URL:''}}));
try{
  const db=await mf.getD1Database('DB');
  if(!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first())throw new Error('原持久数据库不存在');
  await db.prepare('INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,'advanced',JSON.stringify(home),1,40*1024**3).run();
  const token=randomBytes(32).toString('hex'),expiresAt=Math.floor(Date.now()/1000)+86400;
  await db.prepare('INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)').bind(createHash('sha256').update(token).digest('hex'),id,expiresAt).run();
  const file='.tmp/service-detail-qa-session.json';await writeFile(file,JSON.stringify({homeId:id,token,expiresAt},null,2)+'\n',{mode:0o600});await chmod(file,0o600);
  console.log({homeId:id,services:5,existingRowsPreserved:true,sessionFile:file});
}finally{await mf.dispose();}
