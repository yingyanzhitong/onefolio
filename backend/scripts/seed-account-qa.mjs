import {readFile, writeFile, chmod} from "node:fs/promises";
import {randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {localContext,seedNewHome} from "./local-context.mjs";
import {hashPassword, verifyPassword} from "../src/password.ts";

if (spawnSync("lsof", ["-tiTCP:8787", "-sTCP:LISTEN"]).status === 0) throw new Error("请先停止8787服务，避免并发打开持久数据库");
const id = "qa-account-20261104", phone = "18800001104", file = ".tmp/account-qa-credentials.json";
let credentials;
try {credentials = JSON.parse(await readFile(file,"utf8"));} catch (error) {if (error.code !== "ENOENT") throw error;}
credentials ||= {homeId:id, phone, password:randomBytes(24).toString("base64url")};
if (credentials.homeId !== id || credentials.phone !== phone) throw new Error("已有QA凭据属于其他账号，保留原文件");
const references=JSON.parse(await readFile(".tmp/reference-homes.json","utf8"));
const home={...references["reference-2"],id,name:"待完善主页",logo:"",memberStatus:2};
const documents=[
  ["terms","本机联调用户条款示例","<h2>本机联调用户条款示例</h2><p>测试范围为独立QA账号、表单与页面跳转。</p>"],
  ["privacy","本机联调隐私政策示例","<h2>本机联调隐私政策示例</h2><p>本用例覆盖协议读取、返回与输入状态保留。</p>"],
];
const context=await localContext();
try {
  const {db,state}=context;
  if (!await db.prepare("SELECT id FROM tenants WHERE id='demo'").first()) throw new Error("原持久数据库不存在");
  await seedNewHome(db,id,home,"advanced",40*1024**3);
  const existing=await db.prepare("SELECT id AS tenant_id,password_hash FROM tenants WHERE phone=?").bind(phone).first();
  if(existing){if(existing.tenant_id!==id||!verifyPassword(credentials.password,existing.password_hash))throw new Error("已有账号与QA凭据不一致，保留原账号");}
  else await db.prepare("UPDATE tenants SET phone=?,password_hash=? WHERE id=?").bind(phone,hashPassword(credentials.password),id).run();
  for(const [key,title,html]of documents){
    await db.prepare("INSERT INTO legal_documents(id,title,html,version) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(key,title,html,"qa-auth-20261104").run();
    const actual=await db.prepare("SELECT version FROM legal_documents WHERE id=?").bind(key).first();
    if(actual.version!=="qa-auth-20261104")throw new Error("已有协议为其他版本，保留协议并停止自动登录验收");
  }
  await writeFile(file,JSON.stringify(credentials,null,2)+"\n",{mode:0o600});await chmod(file,0o600);
  console.log({homeId:id,credentialsFile:file,passwordPrinted:false,legalDocuments:"显式本机联调用例",existingRowsPreserved:true});
} finally {await context.dispose();}
