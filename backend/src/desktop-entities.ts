import { ApiError, now, requireValue } from "./types";

type Row = Record<string, any>;
export const desktopEntities: Record<string, string> = {
  userCustomer: "customers",
  customerLedger: "customer_ledger",
  schedule: "schedules",
  onlineBooking: "bookings",
  selectPhoto: "selection_projects",
  selectPhotoDetail: "selection_photos",
};
export function businessTimestamp(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value).replace(" ", "T");
  const dated = /^\d{4}-\d{2}-\d{2}$/.test(text) ? text + "T00:00:00" : text;
  const result = Date.parse(
    /(?:Z|[+-]\d{2}:?\d{2})$/.test(dated) ? dated : dated + "+08:00",
  );
  if (!Number.isFinite(result))
    throw new ApiError(400, "INVALID_INPUT", "日期格式无效");
  return Math.floor(result / 1000);
}
export function encodeDesktopEntity(
  collection: string,
  tenantId: string,
  id: string,
  row: Row,
) {
  const moneyKey =
    collection === "userCustomer"
      ? "storageBalance"
      : collection === "selectPhoto"
        ? "addPhotoAmount"
        : null;
  if (moneyKey) {
    const value = row[moneyKey];
    const amount = Number(value || 0);
    requireValue(
      (value == null ||
        typeof value === "number" ||
        typeof value === "string") &&
        Number.isFinite(amount) &&
        amount >= 0 &&
        amount <= Number.MAX_SAFE_INTEGER / 100 &&
        Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001,
      "金额最多两位小数且不能为负数",
    );
  }
  const base = { tenant_id: tenantId, id, metadata: { legacy: row } };
  switch (collection) {
    case "userCustomer":
      return {
        ...base,
        name: row.name || "",
        phone: row.phone || null,
        storage_balance: row.storageBalance || 0,
      };
    case "customerLedger":
      return {
        ...base,
        customer_id: String(row.customerId),
        action: row.action,
        cents: row.cents,
        request_key: row.requestKey,
        created_at: businessTimestamp(row.createTime) || now(),
      };
    case "schedule":
      return {
        ...base,
        customer_id:
          !row.customerId || String(row.customerId) === "0"
            ? null
            : String(row.customerId),
        customer_name: row.customerName || "",
        phone: row.phone || null,
        start_at: businessTimestamp(row.startTime),
        is_pending: Number(!!row.isPending),
      };
    case "onlineBooking":
      return {
        ...base,
        status: Number(row.status ?? 0),
        start_at: businessTimestamp(row.startTime || row.arrivalTime),
      };
    case "selectPhoto":
      return {
        ...base,
        name: row.name || "",
        status: Number(row.status || 1),
        optional_total: Number(row.optionalTotal || 0),
        add_photo_amount: row.addPhotoAmount || 0,
      };
    case "selectPhotoDetail":
      return {
        ...base,
        project_id: String(row.selectPhotoId),
        type: Number(row.type || 0),
        selected: Number(row.isSelected === 1),
        note: row.selectNote || "",
        labels: row.labelContent || "",
        sort_order: row.orderNumber || 0,
      };
    default:
      throw new Error("UNKNOWN_DESKTOP_ENTITY");
  }
}
export function decodeDesktopEntity(collection: string, row: Row): Row {
  const legacy = row.metadata.legacy;
  switch (collection) {
    case "userCustomer":
      return {
        ...legacy,
        name: row.name,
        phone: row.phone || "",
        storageBalance: Number(row.storage_balance),
      };
    case "schedule":
      return { ...legacy, isPending: row.is_pending };
    case "onlineBooking":
      return { ...legacy, status: row.status };
    case "selectPhoto":
      return {
        ...legacy,
        name: row.name,
        status: row.status,
        optionalTotal: row.optional_total,
        addPhotoAmount: Number(row.add_photo_amount),
      };
    case "selectPhotoDetail":
      return {
        ...legacy,
        type: row.type,
        isSelected: row.selected,
        selectNote: row.note,
        labelContent: Array.isArray(row.labels) ? row.labels.filter(value => typeof value === "string").join(";") : typeof row.labels === "string" ? row.labels : "",
      };
    default:
      return legacy;
  }
}
