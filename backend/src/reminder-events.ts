import { now, type Env } from "./types";

export const reminderKinds = [
  {
    id: "schedule",
    group: "task",
    title: "拍摄前提醒",
    description: "在已确定的拍摄时间前提醒，可选择提前1小时、3小时或24小时。",
  },
  {
    id: "booking",
    group: "progress",
    title: "线上预约",
    description: "客户提交预约，以及预约处理和取消时提醒。",
  },
  {
    id: "selection",
    group: "progress",
    title: "客户选片完成",
    description: "客户正式提交选片结果后提醒摄影师。",
  },
  {
    id: "selection_status",
    group: "progress",
    title: "选片与交付进度",
    description: "项目开始选片、精修可下载或已完成时提醒摄影师。",
  },
  {
    id: "visitor",
    group: "visitor",
    title: "访客访问",
    description: "同一访客每天首次访问主页时提醒。",
  },
  {
    id: "like",
    group: "visitor",
    title: "作品与套餐点赞",
    description: "同一访客对同一内容每天首次点赞时提醒。",
  },
  {
    id: "membership_expiring",
    group: "account",
    title: "会员即将到期",
    description: "会员到期前3天提醒，同一到期时间只提醒一次。",
  },
  {
    id: "membership_expired",
    group: "account",
    title: "会员已到期",
    description: "会员到期后提醒，同一到期时间只提醒一次。",
  },
  {
    id: "membership",
    group: "account",
    title: "会员开通与续费",
    description: "会员权益生效或有效期延长时提醒。",
  },
  {
    id: "reward",
    group: "account",
    title: "邀请奖励到账",
    description: "邀请注册、付费邀请奖励实际到账时提醒。",
  },
  {
    id: "storage",
    group: "account",
    title: "扩容开通",
    description: "存储空间实际扩容开通后提醒。",
  },
  {
    id: "storage_low",
    group: "account",
    title: "存储空间不足",
    description: "可用空间低于总容量10%时，每天最多提醒一次。",
  },
] as const;
export type ReminderKind = (typeof reminderKinds)[number]["id"];
export interface ReminderPayload {
  title: string;
  subject: string;
  detail: string;
  status: string;
  time: string;
  page: string;
  actor?: string;
  place?: string;
  quantity?: number;
  amount?: number;
  source?: {
    collection: string;
    id: string;
    startTime?: string;
    leadMinutes?: number;
    status?: number;
  };
}
export function reminderTime(stamp = now()) {
  return new Date((stamp + 8 * 3600) * 1000)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
}
export function reminderStatements(
  env: Env,
  tenantId: string,
  kind: ReminderKind,
  key: string,
  payload: ReminderPayload,
  due = now(),
  expires = due + 86400,
) {
  const stamp = now();
  return [
    env.DB.prepare(
      `INSERT INTO notifications(tenant_id,event_key,kind,title,content,path,payload,created_at,visible_at,due_at,expires_at,wechat_state)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,'pending' FROM tenants WHERE id=? AND status='active'
    ON CONFLICT(tenant_id,event_key) DO NOTHING`,
    ).bind(
      tenantId,
      key,
      kind,
      payload.title,
      payload.detail,
      payload.page,
      JSON.stringify(payload),
      stamp,
      due,
      due,
      expires,
      tenantId,
    ),
  ];
}
