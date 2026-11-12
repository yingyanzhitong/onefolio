import {createHash, createCipheriv, createDecipheriv, randomBytes} from "node:crypto";
import {createReadStream, createWriteStream} from "node:fs";
import {appendFile, mkdir, readFile, rename, stat, unlink, writeFile} from "node:fs/promises";
import {dirname, join} from "node:path";
import {pipeline} from "node:stream/promises";
import {pathToFileURL} from "node:url";
import {signedCosHeaders} from "../src/cos.ts";

const magic = Buffer.from("FOLIOBK1");
async function digest(file, algorithm = "sha256", encoding = "hex") {
  const hash = createHash(algorithm);
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest(encoding);
}
function safeName(name) {
  if (!/^[A-Za-z0-9_./-]+$/.test(name) || name.startsWith("/") || name.split("/").some(part => !part || part === "." || part === "..")) throw new Error("INVALID_BACKUP_NAME");
  return name;
}
function objectUrl(env, key) {
  return new URL(`https://${env.COS_BUCKET}.cos.${env.COS_REGION}.myqcloud.com/${key.split("/").map(encodeURIComponent).join("/")}`);
}
async function request(env, key, method, extra = {}, body) {
  const url = objectUrl(env, key);
  return fetch(url, {method, headers: await signedCosHeaders(env, url, method, extra),
    ...(body ? {body, duplex: "half"} : {}), signal: AbortSignal.timeout(300000), redirect: "error"});
}
async function encryptionKey(path) {
  const hex = (await readFile(path,"utf8")).trim();
  if (!/^[a-f0-9]{64}$/.test(hex)) throw new Error("BACKUP_KEY_INVALID");
  return Buffer.from(hex,"hex");
}

export async function uploadBackup(env, source, logicalName) {
  safeName(logicalName);
  const prefix = safeName(env.BACKUP_COS_PREFIX || "yingji/backups/postgres");
  const encrypted = join(env.BACKUP_SPOOL, `${logicalName}.gcm`), manifest = `${encrypted}.json`;
  await mkdir(dirname(encrypted), {recursive: true, mode: 0o700});
  const plainSha256 = await digest(source), key = await encryptionKey(env.BACKUP_KEY_FILE);
  let record;
  try {record = JSON.parse(await readFile(manifest,"utf8"));} catch (error) {if (error.code !== "ENOENT") throw error;}
  if (record) {
    if (record.plainSha256 !== plainSha256 || record.keyId !== createHash("sha256").update(key).digest("hex").slice(0,16)) throw new Error("BACKUP_SOURCE_CHANGED");
    if (await digest(encrypted) !== record.sha256) throw new Error("BACKUP_SPOOL_CORRUPT");
  } else {
    const temporary = `${encrypted}.${randomBytes(8).toString("hex")}.partial`, iv = randomBytes(12);
    try {
      await writeFile(temporary,Buffer.concat([magic,iv]),{mode:0o600,flag:"wx"});
      const cipher = createCipheriv("aes-256-gcm",key,iv);
      cipher.setAAD(magic);
      await pipeline(createReadStream(source),cipher,createWriteStream(temporary,{flags:"a"}));
      await appendFile(temporary,cipher.getAuthTag());
      await rename(temporary,encrypted);
    } catch (error) {await unlink(temporary).catch(()=>{}); throw error;}
    record = {format:1, objectKey:`${prefix}/${logicalName}.gcm`, plainSha256, sha256:await digest(encrypted),
      md5:await digest(encrypted,"md5","base64"), bytes:(await stat(encrypted)).size,
      keyId:createHash("sha256").update(key).digest("hex").slice(0,16), createdAt:new Date().toISOString()};
    await writeFile(manifest,JSON.stringify(record,null,2),{mode:0o600,flag:"wx"});
  }
  const result = await request(env,record.objectKey,"PUT",{"content-type":"application/octet-stream","content-length":String(record.bytes),
    "content-md5":record.md5,"x-cos-meta-sha256":record.sha256,"x-cos-forbid-overwrite":"true"},createReadStream(encrypted));
  await result.arrayBuffer();
  if (!result.ok && result.status !== 409 && result.status !== 412) throw new Error(`BACKUP_UPLOAD_HTTP_${result.status}`);
  const head=await request(env,record.objectKey,"HEAD");
  if (!head.ok || Number(head.headers.get("content-length")) !== record.bytes || head.headers.get("x-cos-meta-sha256") !== record.sha256) throw new Error("BACKUP_REMOTE_VERIFY_FAILED");
  // The receipt is itself an immutable, verifiable recovery input.
  const manifestBytes=Buffer.from(JSON.stringify(record,null,2));
  const saved=await request(env,`${record.objectKey}.json`,"PUT",{"content-type":"application/json","content-length":String(manifestBytes.length),
    "content-md5":createHash("md5").update(manifestBytes).digest("base64")},manifestBytes);
  await saved.arrayBuffer();
  if (!saved.ok) throw new Error(`BACKUP_MANIFEST_HTTP_${saved.status}`);
  await writeFile(`${encrypted}.uploaded.json`,JSON.stringify({...record,verifiedAt:new Date().toISOString()},null,2),{mode:0o600});
  return record;
}

export async function restoreBackup(env, receipt, destination) {
  const record=JSON.parse(await readFile(receipt,"utf8"));
  const prefix=safeName(env.BACKUP_COS_PREFIX || "yingji/backups/postgres");
  if (!record.objectKey?.startsWith(`${prefix}/`) || !/^[a-f0-9]{64}$/.test(record.sha256) || !/^[a-f0-9]{64}$/.test(record.plainSha256)) throw new Error("BACKUP_RECEIPT_INVALID");
  try {await stat(destination); throw new Error("RESTORE_DESTINATION_EXISTS");} catch(error) {if(error.code!=="ENOENT") throw error;}
  await mkdir(dirname(destination),{recursive:true,mode:0o700});
  const encrypted=`${destination}.${randomBytes(8).toString("hex")}.gcm`, plain=`${encrypted}.partial`;
  try {
    const response=await request(env,record.objectKey,"GET");
    if(!response.ok || !response.body) throw new Error(`BACKUP_DOWNLOAD_HTTP_${response.status}`);
    await pipeline(response.body,createWriteStream(encrypted,{flags:"wx",mode:0o600}));
    if((await stat(encrypted)).size!==record.bytes || await digest(encrypted)!==record.sha256) throw new Error("BACKUP_CHECKSUM_MISMATCH");
    const header=Buffer.alloc(20), tail=Buffer.alloc(16);
    const {open}=await import("node:fs/promises");
    const file=await open(encrypted,"r");
    try {await file.read(header,0,20,0);await file.read(tail,0,16,record.bytes-16);} finally {await file.close();}
    if(!header.subarray(0,8).equals(magic)) throw new Error("BACKUP_FORMAT_INVALID");
    const decipher=createDecipheriv("aes-256-gcm",await encryptionKey(env.BACKUP_KEY_FILE),header.subarray(8));
    decipher.setAAD(magic);decipher.setAuthTag(tail);
    await pipeline(createReadStream(encrypted,{start:20,end:record.bytes-17}),decipher,createWriteStream(plain,{flags:"wx",mode:0o600}));
    if(await digest(plain)!==record.plainSha256) throw new Error("BACKUP_PLAINTEXT_MISMATCH");
    await rename(plain,destination);
    return {objectKey:record.objectKey,plainSha256:record.plainSha256,status:"restored"};
  } finally {await unlink(encrypted).catch(()=>{});await unlink(plain).catch(()=>{});}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [operation,input,output]=process.argv.slice(2);
  if(!["upload","restore"].includes(operation)||!input||!output) throw new Error("需要 upload 文件 备份名，或 restore 回执 目标文件");
  const result=operation==="upload"?await uploadBackup(process.env,input,output):await restoreBackup(process.env,input,output);
  console.log(JSON.stringify(result));
}
