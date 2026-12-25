import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID, createHash} from "node:crypto";
import sharp from "sharp";
import {cleanup} from "../.tmp/node/index.mjs";
import {nativeContext} from "./native-context.mjs";
import {generatePreviews, processNextImagePreview} from "../.tmp/node/image-previews.mjs";
import {signMediaResponse} from "../.tmp/node/node-media.mjs";

const limit = 32 * 1024 ** 2;
test("32 MiB 及以内的图片和视频不生成预览，拒绝其他工作室的路径", async () => {
  assert.equal(await generatePreviews({}, {expected_size: limit, mime:"image/jpeg"}), 0);
  assert.equal(await generatePreviews({}, {expected_size: limit+1, mime:"video/mp4"}), 0);
  await assert.rejects(generatePreviews({}, {expected_size:limit+1, mime:"image/jpeg", tenant_id:"a",
    id:"id", object_key:"yingji/published/b/id.jpg"}), /INVALID_PREVIEW_KEY/);
});

test("大图异步生成、失败重试、幂等和签名隔离", async t => {
  const ctx = await nativeContext({configured:true});
  t.after(() => ctx.dispose());
  const {db, env} = ctx;
  env.CDN_AUTH_KEY = "fixture";
  const id = randomUUID(), key = "yingji/published/a/"+id+".jpg", url=env.CDN_BASE_URL+"/"+key;
  await db.query(`INSERT INTO uploads(id,tenant_id,request_key,original_name,mime,expected_size,staging_key,object_key,expires_at,created_at)
    VALUES($1,'a','key','test.jpg','image/jpeg',$2,'staging',$3,9999999999,1)`,[id,limit+1,key]);
  await db.query("UPDATE uploads SET status='complete',url=$1 WHERE id=$2",[url,id]);
  const original=Buffer.alloc(limit+1);
  (await sharp({create:{width:3000,height:2000,channels:3,background:"blue"}}).jpeg().withMetadata({orientation:6}).toBuffer()).copy(original);
  const objects=new Map();
  let fail=true, reads=0;
  env.COS_FETCH=async (location,{method,body,headers})=>{
    const path=location.pathname.slice(1);
    if (method==="GET" && path===key) {
      reads++;
      return new Response(original,{headers:{"content-length":String(original.length),"x-cos-meta-upload-id":id}});
    }
    assert.ok([key+".thumb.jpg",key+".preview.jpg"].includes(path));
    if(method==="HEAD") return objects.has(path) ? new Response(null,{headers:objects.get(path).headers}) : new Response(null,{status:404});
    assert.equal(method,"PUT");
    assert.equal(headers["x-cos-forbid-overwrite"],"true");
    assert.ok(!objects.has(path));
    if (fail && path.endsWith(".thumb.jpg")) return new Response(null,{status:503});
    objects.set(path,{body,headers:{...headers,"content-length":String(body.length)}});
    return new Response(null);
  };
  const sign=()=>signMediaResponse({home:{id:"a"},image:url+"?of_thumb=old",other:url.replace("/a/","/b/")},"/v1/me","",env,true);
  await assert.rejects(processNextImagePreview(env), /PREVIEW_WRITE_503/);
  assert.equal(await processNextImagePreview(env),false);
  assert.doesNotMatch((await sign()).image,/of_thumb/);
  fail=false;
  await db.query("UPDATE uploads SET preview_attempted_at=0 WHERE id=$1",[id]);
  assert.equal(await processNextImagePreview(env),true);
  assert.equal(await processNextImagePreview(env),false);
  const output=await sign(), params=new URL(output.image).searchParams;
  assert.equal(output.other,url.replace("/a/","/b/"));
  for (const [variant,edge] of [["thumb",600],["preview",2560]]) {
    const path=key+"."+variant+".jpg";
    const info=await sharp(objects.get(path).body).metadata();
    assert.equal(info.height,edge);
    assert.equal(info.format,"jpeg");
    assert.equal(info.exif,undefined);
    assert.equal(params.get("of_"+variant),createHash("md5").update(env.CDN_AUTH_KEY+"/"+path+params.get("t")).digest("hex"));
  }
  await db.query("UPDATE uploads SET preview_attempted_at=NULL,preview_ready_at=NULL WHERE id=$1",[id]);
  assert.equal(await processNextImagePreview(env),true);
  assert.equal(reads,2);
  const deleted=[];
  env.COS_FETCH=async (location,{method})=>{
    assert.equal(method,"DELETE");
    deleted.push(location.pathname.slice(1));
    return new Response(null,{status:204});
  };
  await cleanup(env);
  assert.deepEqual(deleted,[key+".thumb.jpg",key+".preview.jpg",key]);
  assert.doesNotMatch((await sign()).image,/of_preview/);
  assert.equal(await processNextImagePreview(env),false);
});
