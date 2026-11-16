import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeContext,nativeHome,hash} from './native-context.mjs';
import {seedHome} from './native-model.mjs';
const configured=Boolean(process.env.PG_TEST_CONFIG);
const future=new Date(Date.now()+30*86400000).toISOString().slice(0,10);
async function setup(t){
 const c=await nativeContext();t.after(()=>c.dispose());
 await seedHome(c.db,'c',nativeHome('c'),{plan:'advanced',published:1});
 await c.db.prepare('INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,?,?)').bind(hash('c'.repeat(64)),'c',Math.floor(Date.now()/1000)+86400).run();
 async function call(path,method='GET',data,token=c.tokens.a,status=200){const r=await c.request(path,{method,data,token});assert.equal(r.status,status,await r.clone().text());return r.json();}
 await call('/v1/me/schedules/settings','PATCH',{onlineBooking:1,dailySingleQuantity:10,cusSessions:[{startTime:'12:00',maxQuantity:1},{startTime:'18:00',maxQuantity:2}]});
 const body=(key='test-key',time='12:00')=>({requestKey:key,visitorName:'预约客户',visitorPhone:'13800001111',arrivalTime:future+' '+time,servicePackageId:'',remarks:'客户备注'});
 return {...c,call,body,root:'/v1/public/homes/a/bookings'};
}
test('预约提交、持久化待确认、本人隔离、取消释放容量和整单幂等',{skip:!configured},async t=>{
 const c=await setup(t),{call,root}=c;
 await call(root,'POST',c.body(),' ',401);
 const options=await call('/v1/public/homes/a/booking-options?month='+future.slice(0,7),'GET',undefined,'');
 assert(options.days.find(x=>x.date===future).sessions.includes('12:00'));
 const row=await call(root,'POST',c.body(),c.tokens.b,201);assert.equal(row.status,0);
 assert.equal((await c.db.prepare('SELECT status FROM bookings WHERE tenant_id=? AND id=?').bind('a',row.id).first()).status,0);
 assert.equal((await call(root,'POST',c.body(),c.tokens.b,201)).id,row.id);
 assert.equal((await call('/v1/me/bookings?status=0&keyword=13800001111')).total,1);
 assert.equal((await call(root+'?status=0','GET',undefined,'c'.repeat(64))).total,0);
 await call(root+'/'+row.id,'PATCH',{status:3},'c'.repeat(64),404);
 await call(root+'/'+row.id,'PATCH',{status:1},c.tokens.b,400);
 await call(root,'POST',c.body('second'),'c'.repeat(64),409);
 await call(root+'/'+row.id,'PATCH',{status:3},c.tokens.b);
 await call(root+'/'+row.id,'PATCH',{status:3},c.tokens.b);
 assert.equal((await call(root+'?status=3','GET',undefined,c.tokens.b)).total,1);
 const next=await call(root,'POST',c.body('second'),'c'.repeat(64),201);assert.notEqual(next.id,row.id);
 assert.equal((await call(root+'?status=0','GET',undefined,c.tokens.b)).total,0);
});
test('确认后带入档期且同一预约只能创建一个档期，客户不可取消已确认预约',{skip:!configured},async t=>{
 const c=await setup(t),row=await c.call(c.root,'POST',c.body(),c.tokens.b,201);
 await c.call('/v1/me/schedules','POST',{onlineBookingId:row.id,status:'confirmed',customerName:'预约客户',phone:'13800001111',isPending:0,startTime:future+' 12:00:00',isSettle:0},undefined,400);
 await c.call('/v1/me/bookings/'+row.id,'PATCH',{status:1});
 await c.call(c.root+'/'+row.id,'PATCH',{status:3},c.tokens.b,409);
 const data={onlineBookingId:row.id,status:'confirmed',customerName:'预约客户',phone:'13800001111',isPending:0,startTime:future+' 12:00:00',isSettle:0};
 const first=await c.call('/v1/me/schedules','POST',data),again=await c.call('/v1/me/schedules','POST',data);
 assert.equal(first.id,again.id);
 assert.equal((await c.call('/v1/me/bookings/'+row.id)).scheduleId,String(first.id));
 const schedules=await c.call('/v1/me/schedules');assert.equal(schedules.items.length,1);
 await c.call('/v1/me/bookings/'+row.id,'PATCH',{status:2},undefined,409);
});
test('同一场次并发预约只成功一笔，重复请求仅产生一条记录',{skip:!configured},async t=>{
 const c=await setup(t);
 const results=await Promise.all([c.request(c.root,{method:'POST',data:c.body('one'),token:c.tokens.b}),c.request(c.root,{method:'POST',data:c.body('two'),token:'c'.repeat(64)})]);
 assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
 assert.equal((await c.call('/v1/me/bookings?status=0')).total,1);
 const same=await Promise.all([c.call(c.root,'POST',c.body('same','18:00'),c.tokens.b,201),c.call(c.root,'POST',c.body('same','18:00'),c.tokens.b,201)]);
 assert.equal(same[0].id,same[1].id);
});
test('关停、会员到期、未公开、关闭星期、过期日期和不可见套餐均不能预约',{skip:!configured},async t=>{
 const c=await setup(t),query='/v1/public/homes/a/booking-options?month='+future.slice(0,7);
 assert.equal((await c.call('/v1/public/homes/a','GET',undefined,'')).bookingEnabled,true);
 await c.call(c.root,'POST',{...c.body(),servicePackageId:'missing'},c.tokens.b,400);
 await c.call(c.root,'POST',{...c.body(),arrivalTime:'2000-01-01 12:00'},c.tokens.b,409);
 await c.call('/v1/me/schedules/settings','PATCH',{openSchedule:''});
 assert.equal((await c.call(query,'GET',undefined,'')).days.some(day=>day.available),false);
 await c.call('/v1/me/schedules/settings','PATCH',{openSchedule:'1;2;3;4;5;6;7',onlineBooking:0});
 await c.call(c.root,'POST',c.body(),c.tokens.b,403);
 assert.equal((await c.call('/v1/public/homes/a','GET',undefined,'')).bookingEnabled,false);
 await c.call('/v1/me/schedules/settings','PATCH',{onlineBooking:1});
 await c.call('/v1/me/home','PATCH',{published:false});await c.call(query,'GET',undefined,'',403);
 await c.call('/v1/me/home','PATCH',{published:true});
 await c.db.query('UPDATE tenants SET membership_expires_at=$2 WHERE id=$1',['a',1]);
 await c.call(c.root,'POST',c.body(),c.tokens.b,403);
});
