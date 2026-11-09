import {readFile, writeFile, chmod} from "node:fs/promises";
import {createHash, randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {Miniflare, convertV4MiniflareOptions} from "miniflare";

if(spawnSync("lsof",["-tiTCP:8787","-sTCP:LISTEN"]).status===0)throw Error("请先停止8787服务，避免并发打开持久库");
const references=JSON.parse(await readFile(".tmp/reference-homes.json","utf8"));
const base=references["reference-3"],serviceHome=Object.values(references).find(home=>home.services.length>=2);
const categories=[{id:"7101",name:"人像",cover:base.works[0].cover,children:[{id:"7103",name:"室内",cover:base.works[0].cover}]},{id:"7102",name:"纪实",cover:base.works[1].cover}];
const works=Array.from({length:21},(_,index)=>{
  const original=base.works[index%base.works.length],category=index%3===2?"7102":"7101";
  const child=index%3===0;
  return {...original,id:String(8101+index),name:`作品 ${String(index+1).padStart(2,"0")}`,collectionId:undefined,categoryId:category,categoryIds:child?[category,"7103"]:[category],categoryNames:child?["人像","室内"]:[category==="7101"?"人像":"纪实"],coverAspectRatio:original.coverAspectRatio||1.5,picTotal:original.picTotal||original.images.length};
});
const services=serviceHome.services.slice(0,3).map((item,index)=>({...item,id:String(9101+index),categoryId:index===1?"7202":"7201",categoryIds:[index===1?"7202":"7201"],published:true}));
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:".tmp/index.js",compatibilityDate:"2026-11-03",d1Databases:["DB"],resourcePersistencePath:".wrangler/state/local-cos"}));
try{
  const db=await mf.getD1Database("DB");if(!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first())throw Error("原持久库不存在");
  const sessions={};
  for(const[mode,memberStatus]of[["active",2],["unopened",0],["expired",5]]){
    const id=`qa-work-list-${mode}-20261105`;
    const home={...base,id,name:"作品列表联调",templateId:1,memberStatus,phone:"13800001105",wechat:"work-list-qa",bookingEnabled:false,works,categories,services,serviceCategories:[{id:"7201",name:"写真",cover:""},{id:"7202",name:"旅拍",cover:""}],servicePackagesEnabled:true,workDisplay:{classifyStyle:0,layoutType:1,opusShowPosition:0,hideAll:false,showHeaders:true},menus:[{kind:"home",name:"首页"},{kind:"works",name:"作品"},{kind:"services",name:"套餐"},{kind:"about",name:"关于"}]};
    await db.prepare("INSERT INTO tenants(id,plan,home_json,published,quota_bytes) VALUES(?,'advanced',?,1,?) ON CONFLICT(id) DO NOTHING").bind(id,JSON.stringify(home),40*1024**3).run();
    const token=randomBytes(32).toString("hex"),expiresAt=Math.floor(Date.now()/1000)+86400;
    await db.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)").bind(createHash("sha256").update(token).digest("hex"),id,expiresAt).run();
    sessions[mode]={token,expiresAt,homeId:id};
  }
  const file=".tmp/work-list-qa-sessions.json";await writeFile(file,JSON.stringify(sessions,null,2)+"\n",{mode:0o600});await chmod(file,0o600);
  console.log({newQaScope:"qa-work-list-*",accounts:3,seededWorksEach:works.length,seededServicesEach:services.length,mediaUploaded:false,existingRowsPreserved:true});
}finally{await mf.dispose();}
