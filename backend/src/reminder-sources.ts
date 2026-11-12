import {
  reminderStatements,
  reminderTime,
  type ReminderKind,
  type ReminderPayload,
} from "./reminder-events";
import { now, type Env } from "./types";

// Time-based conditions are rebuilt from domain rows. Stable event keys preserve
// delivery and read state across restarts and repeated scans.
export async function syncReminderSources(env: Env) {
  const accounts = (
    await env.DB.query<{
      id: string;
      membership_expires_at: number | null;
      quota_bytes: number;
      used_bytes: number;
      reserved_bytes: number;
      notification_settings: { leadMinutes?: number };
    }>(
      "SELECT id,membership_expires_at,quota_bytes,used_bytes,reserved_bytes,notification_settings FROM tenants WHERE status='active' ORDER BY id",
    )
  ).results;
  for (const account of accounts) {
    const stamp = now(),
      lead = account.notification_settings.leadMinutes || 1440;
    const queue = async (
      kind: ReminderKind,
      key: string,
      payload: ReminderPayload,
      due = stamp,
      expires = due + 86400,
    ) => {
      await env.DB.batch(
        reminderStatements(env, account.id, kind, key, payload, due, expires),
      );
    };
    const schedules = (
      await env.DB.query<{
        id: string;
        start_at: number;
        metadata: { legacy: Record<string, any> };
      }>(
        `SELECT id,start_at,metadata FROM schedules
      WHERE tenant_id=$1 AND is_pending=0 AND start_at>$2 AND start_at-$3<=$2+86400`,
        [account.id, stamp, lead * 60],
      )
    ).results;
    for (const schedule of schedules) {
      const row = schedule.metadata.legacy,
        due = schedule.start_at - lead * 60;
      await queue(
        "schedule",
        `schedule:${schedule.id}:${row.startTime}:${lead}`,
        {
          title: `拍摄提醒·${row.customerName || row.userCustomerInfos?.[0]?.name || "客户"}`,
          subject: row.servicePackageName || row.typeName || "拍摄",
          detail: `${row.startTime} ${row.servicePackageName || row.typeName || "拍摄"} ${row.servicePlace || ""}`,
          status: "待拍摄",
          time: reminderTime(schedule.start_at),
          page: `/packages/schedule/detail?id=${encodeURIComponent(schedule.id)}`,
          source: {
            collection: "schedule",
            id: schedule.id,
            startTime: row.startTime,
            leadMinutes: lead,
          },
        },
        Math.max(stamp, due),
        schedule.start_at,
      );
    }
    const expiry = account.membership_expires_at || 0;
    if (expiry > stamp && expiry <= stamp + 3 * 86400)
      await queue("membership_expiring", `membership-expiring:${expiry}`, {
        title: "会员即将到期",
        subject: "会员即将到期",
        detail: "会员将在3天内到期，可查看会员权益和续费方案。",
        status: "即将到期",
        time: reminderTime(expiry),
        page: "/packages/membership/index",
      });
    if (expiry > 0 && expiry <= stamp && expiry > stamp - 86400)
      await queue("membership_expired", `membership-expired:${expiry}`, {
        title: "会员已到期",
        subject: "会员已到期",
        detail: "会员有效期已结束，请查看当前会员状态。",
        status: "已到期",
        time: reminderTime(expiry),
        page: "/packages/membership/index",
      });
    if (
      account.quota_bytes - account.used_bytes - account.reserved_bytes <
      account.quota_bytes * 0.1
    )
      await queue(
        "storage_low",
        `storage-low:${Math.floor((stamp + 28800) / 86400)}`,
        {
          title: "存储空间不足",
          subject: "存储空间不足",
          detail: "可用存储空间不足10%，请清理素材或扩容。",
          status: "空间不足",
          time: reminderTime(stamp),
          page: "/packages/membership/storage",
        },
      );
  }
}
