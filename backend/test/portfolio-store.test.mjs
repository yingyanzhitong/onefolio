import test from "node:test";
import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {randomBytes} from "node:crypto";
import {Pool} from "pg";
import {PostgresDatabase} from "../.tmp/node/postgres.mjs";
import {loadPortfolio,writePortfolio,pageWorks} from "../.tmp/node/portfolio-store.mjs";
import {migratePostgres} from "../scripts/migrate-postgres.mjs";

const file=process.env.PG_TEST_CONFIG;
test("作品领域存储与一万作品游标分页",{skip:!file},async t=>{
  const secret=JSON.parse(await readFile(file,"utf8"));
  const schema=`portfolio_${randomBytes(8).toString("hex")}`;
  const config={host:secret.pg_host || "127.0.0.1",port:secret.pg_port || 15432,database:"folio_shadow",user:"folio_admin",password:secret.pg_admin,max:1};
  const admin=new Pool(config);
  await admin.query(`CREATE SCHEMA ${schema}`);
  const pool=new Pool({...config,options:`-c search_path=${schema}`});
  const db=new PostgresDatabase({primary:{...config,options:`-c search_path=${schema}`}});
  t.after(async()=>{await db.close();await pool.end();await admin.query(`DROP SCHEMA ${schema} CASCADE`);await admin.end();});
  await migratePostgres(pool);
  await db.query("INSERT INTO tenants(id,plan,quota_bytes) VALUES('portfolio','advanced',10000000)");
  const empty={id:"portfolio",name:"作品测试",synopsis:"",logo:"",covers:[],coverVideo:"",videoUrl:"",phone:"",wechat:"",qrCode:"",address:"",latitude:null,longitude:null,templateId:2,categories:[],works:[],services:[],showWorkNames:true,workTitle:"作品",serviceTitle:"套餐",memberStatus:2};
  const tenant={id:"portfolio",version:1,published:1,home_json:JSON.stringify(empty)};
  const home={...empty,unknownMigrationField:{keep:true},categories:[{id:"category",name:"人像",cover:""}],
    works:Array.from({length:10000},(_,i)=>({id:`w${String(i).padStart(5,"0")}`,name:`作品${i}`,description:"",cover:`https://example.com/${i}.jpg`,images:[`https://example.com/${i}.jpg`],categoryId:"category",categoryIds:["category"],categoryOrder:{category:i},pinned:i%500===0,published:i%20!==0,detail:{layout:0,showHeader:true,imageSavingAllowed:true,showCreatedAt:true,showViewCount:true,viewCount:0,shareHomeVisible:true,media:[]}}))};
  const measurements={};
  await t.test("批量创建一万作品并精确恢复原数据",async()=>{
    const started=performance.now();
    await db.transaction(tx=>writePortfolio(tx,tenant,home));
    measurements.bulkSaveMs=Math.round(performance.now()-started);
    await pool.query("ANALYZE tenants; ANALYZE works; ANALYZE work_category_links; ANALYZE work_media");
    assert.deepEqual(JSON.parse((await loadPortfolio(db,tenant.id)).home_json),home);
  });
  await t.test("游标分页覆盖全部作品且无重复，响应不携带媒体全集",async()=>{
    let cursor="";
    const ids=new Set(),started=performance.now();
    do {
      const result=await pageWorks(db,tenant.id,{limit:100,cursor});
      for(const work of result.items){assert(!ids.has(work.id));ids.add(work.id);assert(work.images.length<=1);assert.equal(work.detail?.media?.length ?? 0,0);}
      cursor=result.nextCursor;
    }while(cursor);
    measurements.fullPaginationMs=Math.round(performance.now()-started);
    assert.equal(ids.size,10000);
  });
  await t.test("分类分页过滤隐藏作品，更新后拒绝旧游标",async()=>{
    const first=await pageWorks(db,tenant.id,{limit:31,category:"category",public:true});
    assert(first.items.every(work=>work.published));
    const loaded=await loadPortfolio(db,tenant.id),next=JSON.parse(loaded.home_json);
    next.works[1].name="修改一个作品";
    await db.transaction(tx=>writePortfolio(tx,loaded,next));
    const versions=(await db.query("SELECT id,version FROM works WHERE tenant_id=$1 AND id=ANY($2::text[]) ORDER BY id",[tenant.id,["w00001","w00002"]])).results;
    assert.deepEqual(versions,[{id:"w00001",version:2},{id:"w00002",version:1}]);
    await assert.rejects(pageWorks(db,tenant.id,{limit:31,category:"category",public:true,cursor:first.nextCursor}),error=>error.code==="PAGE_CHANGED");
    await assert.rejects(db.transaction(tx=>writePortfolio(tx,loaded,next)),error=>error.code==="VERSION_CONFLICT");
  });
  await t.test("账号隔离和主页隐藏立即生效",async()=>{
    await assert.rejects(pageWorks(db,"other"),error=>error.code==="HOME_NOT_FOUND");
    const loaded=await loadPortfolio(db,tenant.id);
    await db.transaction(tx=>writePortfolio(tx,loaded,JSON.parse(loaded.home_json),0));
    await assert.rejects(pageWorks(db,tenant.id,{public:true}),error=>error.code==="HOME_NOT_FOUND");
    assert.equal((await pageWorks(db,tenant.id,{limit:1})).items.length,1);
  });
  await t.test("记录分类索引与全量聚合执行计划",async()=>{
    await pool.query("ANALYZE works; ANALYZE work_category_links");
    for(const [name,sql] of Object.entries({indexedCategory:"SELECT w.id,w.name,w.metadata->'legacy'->>'cover' FROM work_category_links c JOIN works w ON w.tenant_id=c.tenant_id AND w.id=c.work_id WHERE c.tenant_id='portfolio' AND c.category_id='category' ORDER BY c.sort_order,c.work_id LIMIT 30",aggregateAll:"SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'cover',metadata->'legacy'->>'cover')) FROM works WHERE tenant_id='portfolio'"})){
      const result=await pool.query(`EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ${sql}`);
      const plan=result.rows[0]["QUERY PLAN"][0];
      measurements[name]={executionMs:plan["Execution Time"],planningMs:plan["Planning Time"],plan:plan.Plan};
    }
    await mkdir(".tmp/self-host-audit",{recursive:true});
    await writeFile(".tmp/self-host-audit/portfolio-performance.json",JSON.stringify(measurements,null,2),{mode:0o600});
  });
});
