// 会员周期按北京时间的自然月计算，月底对齐目标月的最后一天。
const beijingOffset = 8 * 60 * 60 * 1000;

export function addMembershipMonths(timestamp: number, months: number): number {
  const date = new Date(timestamp + beijingOffset), day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.getTime() - beijingOffset;
}

export function remainingMembershipMonths(expiresAt: string | undefined, timestamp = Date.now()): number | null {
  const expiry = Date.parse(expiresAt || "");
  if (!Number.isFinite(expiry) || expiry <= timestamp) return null;
  const current = new Date(timestamp + beijingOffset), end = new Date(expiry + beijingOffset);
  const months = (end.getUTCFullYear() - current.getUTCFullYear()) * 12 + end.getUTCMonth() - current.getUTCMonth();
  const boundary = new Date(addMembershipMonths(timestamp, months) + beijingOffset);
  // 到期日当天的时分秒不额外增加月份，完整一年按12个月计算。
  return Math.max(1, months + (end.getUTCDate() > boundary.getUTCDate() ? 1 : 0));
}
