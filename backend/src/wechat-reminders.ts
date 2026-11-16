import defaultTemplates from "./wechat-reminder-templates";
import { randomToken } from "./crypto";
import { createWechatAccessTokenService } from "./home-code";
import { exchangeWechatCode } from "./wechat-auth";
import {
  reminderKinds,
  type ReminderKind,
  type ReminderPayload,
} from "./reminder-events";
import { syncReminderSources } from "./reminder-sources";
import {
  ApiError,
  now,
  requireValue,
  text,
  type Env,
  type Tenant,
} from "./types";
type Settings = {
  leadMinutes?: number;
  preferences?: Record<string, { enabled: boolean; updatedAt: number }>;
};
type Template = { id: string; fields: Record<string, keyof ReminderPayload> };
export function reminderTemplates(env: Env): Record<string, Template> {
  try {
    const config = env.WECHAT_REMINDER_TEMPLATES
      ? JSON.parse(env.WECHAT_REMINDER_TEMPLATES)
      : env.WECHAT_APP_ID === defaultTemplates.appId
        ? defaultTemplates.templates
        : {};
    return Object.fromEntries(
      reminderKinds.flatMap((kind) => {
        const value = config[kind.id];
        return value &&
          typeof value.id === "string" &&
          /^[\w-]{20,100}$/.test(value.id) &&
          value.fields &&
          Object.keys(value.fields).length >= 2 &&
          Object.keys(value.fields).length <= 5 &&
          Object.entries(value.fields).every(
            ([field, source]) =>
              /^(thing|phrase|time|date|number|amount|name|character_string)\d+$/.test(
                field,
              ) &&
              [
                "subject",
                "detail",
                "status",
                "time",
                "quantity",
                "amount",
                "actor",
                "place",
              ].includes(String(source)),
          )
          ? [[kind.id, value]]
          : [];
      }),
    );
  } catch {
    return {};
  }
}
export async function reminderSettings(env: Env, tenant: Tenant) {
  const templates = reminderTemplates(env);
  const account = await env.DB.prepare(
    "SELECT notification_settings FROM tenants WHERE id=?",
  )
    .bind(tenant.id)
    .first<{ notification_settings: Settings }>();
  const settings = account?.notification_settings || {};
  const credits = (
    await env.DB.prepare(
      "SELECT template_id,COUNT(*) total FROM wechat_subscriptions WHERE tenant_id=? AND state='available' GROUP BY template_id",
    )
      .bind(tenant.id)
      .all<{ template_id: string; total: number }>()
  ).results;
  return {
    leadMinutes: settings.leadMinutes || 1440,
    items: reminderKinds.map((kind) => ({
      ...kind,
      enabled: !!settings.preferences?.[kind.id]?.enabled,
      templateId: templates[kind.id]?.id || "",
      credits:
        credits.find((row) => row.template_id === templates[kind.id]?.id)
          ?.total || 0,
    })),
  };
}
export async function updateReminderSettings(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
) {
  const lead =
    Object.keys(input).length === 1 &&
    [60, 180, 1440].includes(Number(input.leadMinutes));
  if (!lead)
    requireValue(
      Object.keys(input).length === 2 &&
        reminderKinds.some((kind) => kind.id === input.kind) &&
        typeof input.enabled === "boolean",
      "提醒设置无效",
    );
  await env.DB.transaction(async (db) => {
    const account = await db
      .prepare(
        "SELECT notification_settings FROM tenants WHERE id=? AND status='active' FOR UPDATE",
      )
      .bind(tenant.id)
      .first<{ notification_settings: Settings }>();
    if (!account) throw new ApiError(401, "UNAUTHORIZED", "请重新登录");
    const settings = account.notification_settings;
    if (lead) settings.leadMinutes = Number(input.leadMinutes);
    else {
      const kind = String(input.kind),
        previous = settings.preferences?.[kind];
      (settings.preferences ||= {})[kind] = {
        enabled: !!input.enabled,
        updatedAt:
          !previous || (!previous.enabled && input.enabled)
            ? now()
            : previous.updatedAt,
      };
    }
    await db.query("UPDATE tenants SET notification_settings=$2 WHERE id=$1", [
      tenant.id,
      JSON.stringify(settings),
    ]);
  });
  return reminderSettings(env, tenant);
}
export async function authorizeReminder(
  env: Env,
  tenant: Tenant,
  input: Record<string, unknown>,
  transport: typeof fetch = fetch,
) {
  requireValue(
    Object.keys(input).every((key) =>
      ["kind", "templateId", "code", "requestKey"].includes(key),
    ),
    "订阅字段无效",
  );
  const kind = text(input.kind, "提醒类型", 50),
    template = reminderTemplates(env)[kind];
  requireValue(
    template && template.id === input.templateId,
    "提醒模板尚未配置或已变更，请刷新后重试",
  );
  const requestKey = text(input.requestKey, "授权标识", 100);
  requireValue(/^[a-zA-Z0-9_-]{16,100}$/.test(requestKey), "授权标识无效");
  const previous = await env.DB.prepare(
    "SELECT template_id,kind FROM wechat_subscriptions WHERE tenant_id=? AND request_key=?",
  )
    .bind(tenant.id, requestKey)
    .first<{ template_id: string; kind: string }>();
  if (previous) {
    requireValue(
      previous.template_id === template.id && previous.kind === kind,
      "授权标识已使用",
    );
    return { accepted: true };
  }
  const openId = await exchangeWechatCode(
    env,
    text(input.code, "微信登录凭证", 200),
    transport,
  );
  await env.DB.transaction(async (db) => {
    const account = await db
      .prepare(
        "SELECT wechat_app_id,wechat_open_id,notification_settings FROM tenants WHERE id=? AND status='active' FOR UPDATE",
      )
      .bind(tenant.id)
      .first<{
        wechat_app_id: string;
        wechat_open_id: string;
        notification_settings: Settings;
      }>();
    if (
      !account ||
      account.wechat_app_id !== env.WECHAT_APP_ID ||
      account.wechat_open_id !== openId
    )
      throw new ApiError(
        403,
        "WECHAT_ACCOUNT_MISMATCH",
        "请使用当前账号绑定的微信订阅提醒",
      );
    await db
      .prepare(
        `INSERT INTO wechat_subscriptions(tenant_id,request_key,kind,template_id,open_id,created_at) VALUES(?,?,?,?,?,?)
      ON CONFLICT(tenant_id,request_key) DO NOTHING`,
      )
      .bind(tenant.id, requestKey, kind, template.id, openId, now())
      .run();
    const saved = await db
      .prepare(
        "SELECT kind,template_id FROM wechat_subscriptions WHERE tenant_id=? AND request_key=?",
      )
      .bind(tenant.id, requestKey)
      .first<{ kind: string; template_id: string }>();
    requireValue(
      saved?.kind === kind && saved.template_id === template.id,
      "授权标识已使用",
    );
    const settings = account.notification_settings,
      previous = settings.preferences?.[kind];
    (settings.preferences ||= {})[kind] = {
      enabled: true,
      updatedAt: previous?.enabled ? previous.updatedAt : now(),
    };
    await db.query("UPDATE tenants SET notification_settings=$2 WHERE id=$1", [
      tenant.id,
      JSON.stringify(settings),
    ]);
  });
  return { accepted: true };
}
export async function reminderHistory(env: Env, tenant: Tenant) {
  const rows = (
    await env.DB.prepare(
      `SELECT id,kind,title,payload,wechat_state,created_at,sent_at,result_code FROM notifications
    WHERE tenant_id=? AND kind<>'system' ORDER BY id DESC LIMIT 50`,
    )
      .bind(tenant.id)
      .all<{
        id: number;
        kind: string;
        title: string;
        payload: ReminderPayload;
        wechat_state: string;
        created_at: number;
        sent_at: number;
        result_code: string;
      }>()
  ).results;
  return {
    items: rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.payload.title || row.title,
      state: row.wechat_state,
      createdAt: row.created_at,
      sentAt: row.sent_at,
      resultCode: row.result_code,
    })),
  };
}
export function templateData(template: Template, payload: ReminderPayload) {
  return Object.fromEntries(
    Object.entries(template.fields).map(([field, source]) => {
      const value =
        payload[source] ??
        (source === "actor"
          ? "访客"
          : source === "place"
            ? "请查看档期"
            : undefined) ??
        (field.startsWith("number") || field.startsWith("amount") ? 0 : "暂无");
      const limit = field.startsWith("phrase")
        ? 5
        : field.startsWith("name")
          ? 10
          : field.startsWith("thing")
            ? 20
            : 32;
      return [
        field,
        {
          value: Array.from(
            field.startsWith("date")
              ? String(value).slice(0, 10)
              : String(value),
          )
            .slice(0, limit)
            .join(""),
        },
      ];
    }),
  );
}
interface EventRow {
  id: number;
  tenant_id: string;
  kind: ReminderKind;
  payload: ReminderPayload;
  expires_at: number;
  attempts: number;
  settings: Settings;
}
interface Grant {
  request_key: string;
  open_id: string;
  template_id: string;
}
export function createReminderDispatcher(transport: typeof fetch = fetch) {
  const token = createWechatAccessTokenService(transport);
  return async (env: Env) => {
    await syncReminderSources(env);
    const templates = reminderTemplates(env);
    const stamp = now();
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE wechat_subscriptions SET state='consumed' WHERE state='reserved' AND notification_id IN
        (SELECT id FROM notifications WHERE wechat_state='sending' AND lease_until<?)`,
      ).bind(stamp),
      env.DB.prepare(
        "UPDATE notifications SET wechat_state='uncertain',result_code='DELIVERY_UNCONFIRMED' WHERE wechat_state='sending' AND lease_until<?",
      ).bind(stamp),
      env.DB.prepare(
        "UPDATE notifications SET wechat_state='skipped',result_code='EXPIRED' WHERE wechat_state IN('pending','waiting') AND expires_at<=?",
      ).bind(stamp),
    ]);
    if (
      !Object.keys(templates).length ||
      !env.WECHAT_APP_ID ||
      !env.WECHAT_APP_SECRET
    )
      return { sent: 0 };
    const events = (
      await env.DB.query<{ id: number }>(
        `SELECT e.id FROM notifications e JOIN tenants t ON t.id=e.tenant_id
      WHERE e.wechat_state IN('pending','waiting') AND e.due_at<=$1 AND e.expires_at>$1 AND t.status='active'
      AND COALESCE((t.notification_settings->'preferences'->e.kind->>'enabled')::boolean,false)
      AND (e.created_at>=COALESCE((t.notification_settings->'preferences'->e.kind->>'updatedAt')::bigint,0)
        OR (e.kind='schedule' AND e.due_at>=COALESCE((t.notification_settings->'preferences'->e.kind->>'updatedAt')::bigint,0))) ORDER BY e.id LIMIT 50`,
        [stamp],
      )
    ).results;
    let sent = 0;
    for (const candidate of events) {
      const claimed = await env.DB.transaction(async (db) => {
        const event = (
          await db.query<EventRow>(
            `SELECT e.*,t.notification_settings settings FROM notifications e JOIN tenants t ON t.id=e.tenant_id
          WHERE e.id=$1 AND e.wechat_state IN('pending','waiting') AND e.due_at<=$2 AND e.expires_at>$2 AND t.status='active'
          AND COALESCE((t.notification_settings->'preferences'->e.kind->>'enabled')::boolean,false)
          AND (e.created_at>=COALESCE((t.notification_settings->'preferences'->e.kind->>'updatedAt')::bigint,0)
            OR (e.kind='schedule' AND e.due_at>=COALESCE((t.notification_settings->'preferences'->e.kind->>'updatedAt')::bigint,0)))
          FOR UPDATE OF e SKIP LOCKED`,
            [candidate.id, now()],
          )
        ).results[0];
        if (!event || !templates[event.kind]) return null;
        const template = templates[event.kind],
          source = event.payload.source;
        if (source?.collection === "schedule") {
          const current = await db
            .prepare(
              "SELECT start_at,is_pending,metadata FROM schedules WHERE tenant_id=? AND id=?",
            )
            .bind(event.tenant_id, source.id)
            .first<{
              start_at: number;
              is_pending: number;
              metadata: { legacy: Record<string, unknown> };
            }>();
          if (
            !current ||
            current.is_pending ||
            current.start_at <= now() ||
            current.metadata.legacy.startTime !== source.startTime ||
            (source.leadMinutes &&
              source.leadMinutes !== (event.settings.leadMinutes || 1440))
          ) {
            await db
              .prepare(
                "UPDATE notifications SET wechat_state='skipped',result_code='SOURCE_CHANGED',visible_at=253402300799 WHERE id=?",
              )
              .bind(event.id)
              .run();
            return null;
          }
        }
        const grant = (
          await db.query<Grant>(
            `SELECT g.request_key,g.open_id,g.template_id FROM wechat_subscriptions g JOIN tenants t ON t.id=g.tenant_id
          WHERE g.tenant_id=$1 AND g.template_id=$2 AND g.state='available' AND g.open_id=t.wechat_open_id AND t.wechat_app_id=$3
          ORDER BY g.created_at,g.request_key LIMIT 1 FOR UPDATE OF g SKIP LOCKED`,
            [event.tenant_id, template.id, env.WECHAT_APP_ID],
          )
        ).results[0];
        if (!grant) {
          await db
            .prepare(
              "UPDATE notifications SET wechat_state='waiting',result_code='SUBSCRIPTION_REQUIRED' WHERE id=?",
            )
            .bind(event.id)
            .run();
          return null;
        }
        const lease = randomToken();
        await db
          .prepare(
            "UPDATE notifications SET wechat_state='sending',lease_token=?,lease_until=?,attempts=attempts+1 WHERE id=?",
          )
          .bind(lease, now() + 120, event.id)
          .run();
        await db
          .prepare(
            "UPDATE wechat_subscriptions SET state='reserved',notification_id=? WHERE tenant_id=? AND request_key=?",
          )
          .bind(event.id, event.tenant_id, grant.request_key)
          .run();
        return { event, grant, lease, template };
      });
      if (!claimed) continue;
      const { event, grant, lease, template } = claimed,
        payload = event.payload;
      let code: number | undefined;
      let attemptedDelivery = false;
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          attemptedDelivery = false;
          const credential = await token(env, attempt === 1);
          attemptedDelivery = true;
          const response = await transport(
            "https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=" +
              encodeURIComponent(credential),
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              redirect: "manual",
              signal: AbortSignal.timeout(8000),
              body: JSON.stringify({
                touser: grant.open_id,
                template_id: template.id,
                page: payload.page.replace(/^\//, ""),
                data: templateData(template, payload),
                miniprogram_state: {
                  release: "formal",
                  trial: "trial",
                  develop: "developer",
                }[env.WECHAT_CODE_ENV || "release"],
                lang: "zh_CN",
              }),
            },
          );
          const result = (await response.json()) as { errcode?: number };
          code =
            response.ok && typeof result.errcode === "number"
              ? result.errcode
              : undefined;
          if (attempt === 0 && [40001, 40014, 42001].includes(code || 0))
            continue;
          break;
        }
      } catch {
        code = attemptedDelivery ? undefined : -1;
      }
      const success = code === 0,
        retry = code === -1 && event.attempts < 3;
      const state = success
        ? "sent"
        : code === undefined
          ? "uncertain"
          : code === 43101
            ? "waiting"
            : retry
              ? "pending"
              : "failed";
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE notifications SET wechat_state=?,sent_at=?,result_code=?,due_at=?,lease_token='',lease_until=0 WHERE id=? AND lease_token=?",
        ).bind(
          state,
          success ? now() : 0,
          code === undefined ? "DELIVERY_UNCONFIRMED" : String(code),
          now() + (retry ? 60 : 0),
          event.id,
          lease,
        ),
        env.DB.prepare(
          "UPDATE wechat_subscriptions SET state=?,notification_id=CASE WHEN ?='available' THEN NULL ELSE notification_id END WHERE tenant_id=? AND request_key=? AND notification_id=?",
        ).bind(
          success || code === undefined || code === 43101
            ? "consumed"
            : "available",
          success || code === undefined || code === 43101
            ? "consumed"
            : "available",
          event.tenant_id,
          grant.request_key,
          event.id,
        ),
        ...(code === 43101
          ? [
              env.DB.prepare(
                "UPDATE wechat_subscriptions SET state='consumed' WHERE tenant_id=? AND template_id=? AND open_id=? AND state='available'",
              ).bind(event.tenant_id, template.id, grant.open_id),
            ]
          : []),
      ]);
      if (success) sent++;
    }
    return { sent };
  };
}
export const dispatchReminders = createReminderDispatcher();
