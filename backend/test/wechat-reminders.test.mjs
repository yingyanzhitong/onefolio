import test from "node:test";
import assert from "node:assert/strict";
import {nativeContext} from "./native-context.mjs";
import {seedHome,seedDesktop,inspectTenant} from "./native-model.mjs";
import {claimReferralRewards} from "../.tmp/node/referrals.mjs";
import {applyStorage,requestStorage} from "../.tmp/node/storage.mjs";
import {
  authorizeReminder,
  createReminderDispatcher,
  templateData,
} from "../.tmp/node/wechat-reminders.mjs";
const stamp = () => Math.floor(Date.now() / 1000);
const template = {
  id: "template-01234567890123456789",
  fields: {
    thing1: "subject",
    time2: "time",
    thing3: "detail",
    phrase4: "status",
  },
};
async function setup(t) {
  const context=await nativeContext({seed:false});t.after(()=>context.dispose());
  const DB=context.db;
  await seedHome(DB,'a',{id:'a',name:'工作室',works:[],services:[],categories:[],covers:[]},{quota_bytes:1000});
  const tenant=await inspectTenant(DB,'a');
  const env=context.env;
  Object.assign(env,{WECHAT_APP_ID:'wx-test',WECHAT_APP_SECRET:'private-test',WECHAT_CODE_ENV:'trial',
    WECHAT_REMINDER_TEMPLATES:JSON.stringify({selection:template,selection_status:template,schedule:template})});
  await DB.prepare("UPDATE tenants SET wechat_app_id='wx-test',wechat_open_id='private-openid' WHERE id='a'").run();
  return {...context,env,tenant,DB};
}
async function preference(DB,kind,enabled=true,updatedAt=stamp()) {
  await DB.query(`UPDATE tenants SET notification_settings=notification_settings || jsonb_build_object('preferences',
    COALESCE(notification_settings->'preferences','{}') || jsonb_build_object($1::text,$2::jsonb)) WHERE id='a'`,
    [kind,JSON.stringify({enabled,updatedAt})]);
}

async function event(
  DB,
  key = "selection-1",
  kind = "selection",
  payload = {
    title: "客户完成选片",
    subject: "婚礼选片",
    detail: "客户已提交2张照片",
    status: "已完成",
    time: "2026-11-09 16:00",
    page: "/packages/selection/detail?id=1",
  },
) {
  await preference(DB,kind);
  await DB.prepare(`INSERT INTO notifications(tenant_id,event_key,kind,title,content,path,payload,created_at,visible_at,due_at,expires_at,wechat_state)
    VALUES('a',?,?,?,?,?,?,?,?,?,?,'pending')`).bind(key,kind,payload.title,payload.detail,payload.page,JSON.stringify(payload),stamp(),stamp(),stamp(),stamp()+3600).run();

}
async function grant(DB, key = "grant-0001") {
  await DB.prepare(
    "INSERT INTO wechat_subscriptions(tenant_id,request_key,kind,template_id,open_id,created_at) VALUES('a',?,'selection',?,'private-openid',?)",
  )
    .bind(key, template.id, stamp())
    .run();
}
const provider = (send) => async (url, init) =>
  new URL(url).pathname.endsWith("stable_token")
    ? Response.json({ access_token: "private-token", expires_in: 7200 })
    : send(JSON.parse(init.body));
test("订阅授权验证当前微信身份和幂等，不返回openid", async (t) => {
  const { env, tenant, DB } = await setup(t);
  let calls = 0;
  const input = {
    kind: "selection",
    templateId: template.id,
    code: "login-code",
    requestKey: "consent-request-0001",
  };
  const exchange = async () => {
    calls++;
    return Response.json({ openid: "private-openid" });
  };
  assert.deepEqual(await authorizeReminder(env, tenant, input, exchange), {
    accepted: true,
  });
  await authorizeReminder(env, tenant, input, exchange);
  assert.equal(calls, 1);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) total FROM wechat_subscriptions").first())
      .total,
    1,
  );
  await assert.rejects(
    authorizeReminder(
      env,
      tenant,
      { ...input, requestKey: "consent-request-0002" },
      async () => Response.json({ openid: "other-openid" }),
    ),
    (error) => error.code === "WECHAT_ACCOUNT_MISMATCH",
  );
});
test("并发分发只占用一次额度，使用真实订阅协议", async (t) => {
  const { env, DB } = await setup(t);
  await event(DB);
  await grant(DB);
  let sends = 0;
  const dispatch = createReminderDispatcher(
    provider((body) => {
      sends++;
      assert.equal(body.touser, "private-openid");
      assert.equal(body.miniprogram_state, "trial");
      assert.equal(body.page, "packages/selection/detail?id=1");
      return Response.json({ errcode: 0 });
    }),
  );
  await Promise.all([dispatch(env), dispatch(env)]);
  await dispatch(env);
  assert.equal(sends, 1);
  assert.equal(
    (await DB.prepare("SELECT wechat_state AS state FROM notifications").first()).state,
    "sent",
  );
  assert.equal(
    (await DB.prepare("SELECT state FROM wechat_subscriptions").first()).state,
    "consumed",
  );
});
test("未授权等待，43101清理失效额度，网络未知不重发", async (t) => {
  const { env, DB } = await setup(t);
  await event(DB);
  let sends = 0;
  const reject = createReminderDispatcher(
    provider(() => {
      sends++;
      return Response.json({ errcode: 43101 });
    }),
  );
  await reject(env);
  assert.equal(sends, 0);
  assert.equal(
    (await DB.prepare("SELECT wechat_state AS state FROM notifications").first()).state,
    "waiting",
  );
  await grant(DB);
  await grant(DB, "grant-0002");
  await reject(env);
  assert.equal(sends, 1);
  assert.equal(
    (
      await DB.prepare(
        "SELECT COUNT(*) total FROM wechat_subscriptions WHERE state='available'",
      ).first()
    ).total,
    0,
  );
  await grant(DB, "grant-0003");
  const uncertain = createReminderDispatcher(
    provider(() => {
      sends++;
      throw new Error("network");
    }),
  );
  await uncertain(env);
  await uncertain(env);
  assert.equal(sends, 2);
  assert.equal(
    (await DB.prepare("SELECT wechat_state AS state FROM notifications").first()).state,
    "uncertain",
  );
});
test("明确繁忙退还额度，失效令牌刷新一次", async (t) => {
  const { env, DB } = await setup(t);
  await event(DB);
  await grant(DB);
  await createReminderDispatcher(
    provider(() => Response.json({ errcode: -1 })),
  )(env);
  assert.equal(
    (await DB.prepare("SELECT state FROM wechat_subscriptions").first()).state,
    "available",
  );
  await DB.prepare("UPDATE notifications SET due_at=?").bind(stamp()).run();
  let tokens = 0,
    sends = 0;
  await createReminderDispatcher(async (url) => {
    if (new URL(url).pathname.endsWith("stable_token")) {
      tokens++;
      return Response.json({
        access_token: "token-" + tokens,
        expires_in: 7200,
      });
    }
    sends++;
    return Response.json({ errcode: sends === 1 ? 40001 : 0 });
  })(env);
  assert.equal(tokens, 2);
  assert.equal(sends, 2);
  assert.equal(
    (await DB.prepare("SELECT wechat_state AS state FROM notifications").first()).state,
    "sent",
  );
});
test("删除或修改档期取消旧提醒，关闭偏好阻断发送", async (t) => {
  const { env, DB } = await setup(t);
  await grant(DB);
  await event(DB, "schedule-1", "schedule", {
    title: "拍摄提醒",
    subject: "拍摄",
    detail: "拍摄",
    status: "待拍摄",
    time: "2026-11-09 16:00",
    page: "/packages/schedule/detail?id=missing",
    source: {
      collection: "schedule",
      id: "missing",
      startTime: "2026-11-09 16:00:00",
    },
  });
  let sends = 0;
  const dispatch = createReminderDispatcher(
    provider(() => {
      sends++;
      return Response.json({ errcode: 0 });
    }),
  );
  await dispatch(env);
  assert.equal(sends, 0);
  assert.equal(
    (await DB.prepare("SELECT wechat_state AS state FROM notifications").first()).state,
    "skipped",
  );
  await event(DB, "selection-disabled");
  await preference(DB,'selection',false);
  await dispatch(env);
  assert.equal(sends, 0);
});
test("模板字段按微信类型截断", () => {
  const values = templateData(template, {
    subject: "长".repeat(30),
    time: "2026-11-09 12:00",
    detail: "说明",
    status: "这是一个很长的状态",
  });
  assert.equal(values.thing1.value.length, 20);
  assert.equal(values.phrase4.value.length, 5);
  assert.equal(values.time2.value, "2026-11-09 12:00");
});

test("会员、奖励、扩容、空间、档期和预约来源补齐且轮询不重复", async (t) => {
  const context=await setup(t),{env,DB}=context;
  await DB.prepare("INSERT INTO sessions(token_hash,tenant_id,expires_at) VALUES(?,'a',?)").bind((await import('node:crypto')).createHash('sha256').update('d'.repeat(64)).digest('hex'),stamp()+3600).run();
  const kinds = [
    "schedule",
    "booking",
    "selection_status",
    "membership_expiring",
    "membership_expired",
    "membership",
    "reward",
    "storage",
    "storage_low",
  ];
  for(const kind of kinds) await preference(DB,kind,true,stamp()-10);
  const dispatch = createReminderDispatcher(
    provider(() => {
      throw Error("无授权不得发送");
    }),
  );
  const put=(collection,id,data)=>seedDesktop(DB,'a',collection,id,{id,...data});
  await put("selectPhoto", "1", { name: "选片", status: 2 });
  await put("onlineBooking", "1", {
    customerName: "客户",
    status: 1,
    createTime: "2020-01-01 12:00:00",
  });
  await dispatch(env);
  await put('selectPhotoDetail','retouched',{selectPhotoId:'1',type:2,name:'retouched.jpg'});
  assert.equal((await context.request('/v1/me/selections/1/status',{method:'PATCH',token:'d'.repeat(64),data:{status:4}})).status,200);
  assert.equal((await context.request('/v1/desktop/onlineBooking/updateStatus',{method:'POST',token:'d'.repeat(64),data:{id:'1',customerName:'客户',status:2}})).status,200);
  const startTime = new Date(Date.now() + 30 * 60000 + 8 * 3600000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
  await put("schedule", "1", { customerName: "客户", startTime, isPending: 0 });
  const home = {
    id: "a",
    name: "工作室",
    memberStatus: 2,
    membershipExpiresAt: new Date(Date.now() + 86400000).toISOString(),
  };
  await seedHome(DB,'a',home);
  await seedHome(DB,'b',{id:'b',works:[],services:[],categories:[],covers:[]},{plan:'basic',quota_bytes:1000});
  await DB.prepare("INSERT INTO referrals(invitee_id,inviter_id,created_at) VALUES('b','a',?)").bind(stamp()).run();
  await DB.prepare("INSERT INTO referral_rewards(id,tenant_id,invitee_id,kind,days,created_at) VALUES('reward','a','b','registration',3,?)").bind(stamp()).run();
  await claimReferralRewards(env,'a');
  await seedHome(DB,'a',home);
  const request=await requestStorage(env,await inspectTenant(DB,'a'),{offerId:'20g',requestKey:'native-storage-request-1'});
  await applyStorage(env,'a',request.id);
  await DB.prepare("UPDATE tenants SET used_bytes=quota_bytes-1 WHERE id='a'").run();
  await dispatch(env);
  const first = await DB.prepare(
    "SELECT kind,COUNT(*) total FROM notifications GROUP BY kind ORDER BY kind",
  ).all();
  for (const kind of kinds.filter((kind) => kind !== "membership_expired"))
    assert(
      first.results.some((row) => row.kind === kind),
      kind,
    );
  await dispatch(env);
  assert.deepEqual(
    (
      await DB.prepare(
        "SELECT kind,COUNT(*) total FROM notifications GROUP BY kind ORDER BY kind",
      ).all()
    ).results,
    first.results,
  );
  home.membershipExpiresAt = new Date(Date.now() - 60000).toISOString();
  home.memberStatus = 5;
  await seedHome(DB,'a',home);
  await dispatch(env);
  assert.equal(
    (
      await DB.prepare(
        "SELECT COUNT(*) total FROM notifications WHERE kind='membership_expired'",
      ).first()
    ).total,
    1,
  );
});
