import {ApiError, requireValue, text, type Env, type Tenant} from "./types";
import {loadDesktop, commitDesktop, type Row} from "./desktop-store";

const fields = new Set(["customerName", "phone", "typeId", "typeName", "servicePackageId", "servicePackageName", "servicePlace", "lat", "lon", "startTime", "isPending", "amount", "paidAmount", "unpaidAmount", "isSettle", "remark", "remarkPic", "status", "timeSlot", "company", "contacts", "reservedDays", "onlineBookingId"]);
const dateTime = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2} (?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value) && !Number.isNaN(Date.parse(value.replace(" ", "T") + "Z")) && new Date(value.replace(" ", "T") + "Z").toISOString().slice(0, 19).replace("T", " ") === value;
const present = (row: Row): Row => ({...row, status: row.status || "confirmed", timeSlot: row.timeSlot || "specific", company: row.company || "", contacts: row.contacts || [], reservedDays: row.reservedDays || 3, remarkPic: undefined, remarkImages: String(row.remarkPic || "").split(",").filter(Boolean), customerName: row.userCustomerInfos?.map((item: Row) => item.name).filter(Boolean).join("、") || row.customerName || "", phone: row.userCustomerInfos?.[0]?.phone ?? row.phone ?? ""});
const settings = (value: Row = {}): Row => ({openSchedule: "1;2;3;4;5;6;7", dailySingleQuantity: 10, onlineBooking: 0, cusSessions: [], ...value, isPublic: value.isPublic === 1 ? 1 : 0});

// 与既有桌面兼容接口共用租户记录和版本事务，不创建第二份档期数据。
export async function scheduleRequest(env: Env, tenant: Tenant, resource: string, id: string | undefined, method: string, input: Row, query: URLSearchParams): Promise<unknown> {
  if (resource === "schedule" && ["POST","PATCH"].includes(method) && !env.DB.inTransaction) return env.DB.transaction(async db => {
    await db.query("SELECT id FROM tenants WHERE id=$1 FOR UPDATE",[tenant.id]);
    return scheduleRequest({...env,DB:db},tenant,resource,id,method,input,query);
  });
  const loaded = await loadDesktop(env, tenant, "schedule", {}), {repo, stored, home} = loaded;
  // 旧兼容层的“拍摄”是虚拟回退，不把未入库的类型当作原版账号数据。
  repo.state.tables.scheduleType = repo.rows("scheduleType").filter(row => {
    const key = `scheduleType/${row.id}`;
    if (loaded.persistedKeys.has(key)) return true;
    stored.delete(key); return false;
  });
  if (!repo.state.settings.scheduleTypeDefaultsInitialized) {
    const types = repo.rows("scheduleType");
    if (!repo.state.settings["empty:scheduleType"]) {
      const defaults = [
        {id: "default-wedding", name: "婚礼"},
        {id: "default-registration", name: "领证"},
        {id: "default-family", name: "亲子"},
      ];
      for (const type of defaults) {
        if (!types.some(row => row.id === type.id || row.name === type.name)) {
          types.push({...type, orderNumber: types.length});
        }
      }
    }
    repo.state.settings.scheduleTypeDefaultsInitialized = true;
  }
  const rows = repo.rows("schedule");
  const level = home.memberStatus ?? {basic:1,advanced:2,professional:3,team:4}[tenant.plan];
  let result: unknown;
  if (resource === "settings") {
    const current = settings(repo.state.settings.schedule);
    if (method === "GET") return current;
    requireValue(method === "PATCH", "请求方式无效");
    requireValue(Object.keys(input).every(key => ["openSchedule", "dailySingleQuantity", "onlineBooking", "cusSessions", "isPublic"].includes(key)), "设置字段无效");
    const next = {...current, ...input};
    requireValue(typeof next.openSchedule === "string" && /^(?:[1-7](?:;[1-7])*)?$/.test(next.openSchedule) && new Set(next.openSchedule.split(";")).size === next.openSchedule.split(";").length, "开放星期无效");
    requireValue(Number.isInteger(next.dailySingleQuantity) && next.dailySingleQuantity >= 0 && next.dailySingleQuantity <= 99, "每日单量须为0至99");
    requireValue(next.isPublic === 0 || next.isPublic === 1, "公开档期开关无效");
    requireValue(next.onlineBooking === 0 || next.onlineBooking === 1, "预约开关无效");
    if (input.onlineBooking === 1 && ![2,3,4].includes(level)) throw new ApiError(403, "BOOKING_PLAN_REQUIRED", "线上预约功能为高级版及以上会员功能，请升级会员后使用");
    requireValue(Array.isArray(next.cusSessions) && next.cusSessions.length <= 50, "场次无效");
    const times = new Set<string>();
    for (const item of next.cusSessions) {requireValue(item && typeof item === "object", "场次无效");requireValue(typeof item.startTime === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.startTime) && Number.isSafeInteger(item.maxQuantity) && item.maxQuantity >= 0 && item.maxQuantity <= 99 && !times.has(item.startTime), "场次时间或单量无效"); times.add(item.startTime);}
    repo.state.settings.schedule = next; result = next;
  } else if (resource === "types") {
    const types = repo.rows("scheduleType");
    if (method === "GET") return types.slice().sort((a, b) => (a.orderNumber ?? a.sort ?? 0) - (b.orderNumber ?? b.sort ?? 0));
    if (id === "order" && method === "PATCH") {
      requireValue(Array.isArray(input.ids) && input.ids.length === types.length && new Set(input.ids.map(String)).size === types.length && types.every(row => input.ids.some((id: unknown) => String(id) === String(row.id))), "类型排序与当前列表不一致");
      input.ids.forEach((id: unknown, orderNumber: number) => {types.find(row => String(row.id) === String(id))!.orderNumber = orderNumber;});result = true;
    } else {
      const existing = types.find(row => String(row.id) === id);
      if (id && !existing) throw new ApiError(404, "SCHEDULE_TYPE_NOT_FOUND", "类型不存在");
      if (method === "DELETE" && id) {repo.remove("scheduleType", [id]);result = true;}
      else {requireValue((method === "POST" && !id) || (method === "PATCH" && !!id), "请求方式无效");requireValue(Object.keys(input).length === 1 && typeof input.name === "string" && input.name.trim().length > 0 && input.name.length <= 8, "类型名称须为1至8个字");result = repo.upsert("scheduleType", {...existing, ...(id ? {id: existing!.id} : {}), name: input.name.trim()});}
    }
  } else {
    const existing = id ? rows.find(row => String(row.id) === id) : undefined;
    if (id && !existing) throw new ApiError(404, "SCHEDULE_NOT_FOUND", "档期不存在");
    if (method === "GET") {
      if (existing) return present(existing);
      const keyword = query.get("keyword") || "", day = query.get("day"), pending = query.get("pending");
      const items = rows.map(present).filter(row => (!keyword || [row.customerName, row.phone, row.company, row.servicePlace, row.remark, ...row.contacts.flatMap((contact: Row) => [contact.name, contact.phone])].some(value => String(value).includes(keyword))) && (!day || row.startTime?.slice(0, 10) === day) && (pending !== "1" || row.isPending === 1));
      return {items, settings: settings(repo.state.settings.schedule)};
    }
    if (method === "DELETE" && id) {repo.remove("schedule", [id]); result = true;}
    else {
      requireValue((method === "POST" && !id) || (method === "PATCH" && !!id), "请求方式无效");
      requireValue(Object.keys(input).every(key => fields.has(key)), "档期字段无效");
      if (input.onlineBookingId !== undefined) {
        requireValue(typeof input.onlineBookingId === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(input.onlineBookingId),"预约关联无效");
        const booking=repo.rows("onlineBooking").find(row=>String(row.id)===String(input.onlineBookingId));
        requireValue(booking && Number(booking.status)===1,"请先确认预约后再创建档期");
        requireValue(!existing || String(existing.onlineBookingId||"")===String(input.onlineBookingId),"不可更换档期关联预约");
        const linked=rows.find(row=>String(row.onlineBookingId||"")===String(input.onlineBookingId)&&String(row.id)!==id);
        if(linked) return present(linked);
      }
      const next = {...existing, ...input};
      next.status = next.status ?? "confirmed";
      next.timeSlot = next.timeSlot ?? "specific";
      requireValue(["confirmed", "reserved", "blocked"].includes(next.status), "档期状态无效");
      requireValue(["morning", "noon", "afternoon", "evening", "all-day", "specific"].includes(next.timeSlot), "档期时段无效");
      next.company = text(next.company ?? "", "公司", 200, false);
      next.contacts = next.contacts ?? [];
      requireValue(Array.isArray(next.contacts) && next.contacts.length <= 20, "联系人最多20位");
      next.contacts = next.contacts.map((contact: Row) => {
        requireValue(contact && typeof contact === "object" && !Array.isArray(contact) && Object.keys(contact).every(key => ["role", "name", "phone"].includes(key)), "联系人字段无效");
        const role = text(contact.role, "联系人角色", 20), name = text(contact.name, "联系人姓名", 100), phone = text(contact.phone ?? "", "联系人电话", 20, false);
        requireValue(!phone || /^\d{1,20}$/.test(phone), "联系人电话号码无效");
        return {role, name, phone};
      });
      next.reservedDays = next.reservedDays ?? 3;
      requireValue(Number.isInteger(next.reservedDays) && next.reservedDays >= 1 && next.reservedDays <= 365, "预留天数须为1至365");
      next.customerName = text(next.customerName ?? "", "客户姓名", 100, next.status === "confirmed");
      for (const key of ["phone", "typeName", "servicePackageName", "servicePlace", "remark"]) next[key] = text(next[key] ?? "", key, key === "remark" ? 10000 : 200, false);
      requireValue(!next.phone || /^\d{1,20}$/.test(next.phone), "电话号码无效");
      requireValue(next.isPending === 0 || next.isPending === 1, "待定状态无效");
      requireValue(next.status !== "blocked" || next.isPending === 0, "不接单须选择日期");
      if (next.isPending) next.startTime = ""; else requireValue(dateTime(next.startTime), "服务日期时间无效");
      if (next.status === "blocked") {next.amount = 0; next.paidAmount = 0; next.isSettle = 0;}
      for (const key of ["amount", "paidAmount"]) {next[key] = Number(next[key] || 0);requireValue(Number.isFinite(next[key]) && next[key] >= 0 && next[key] <= 1e9 && Math.abs(next[key] * 100 - Math.round(next[key] * 100)) < 1e-5, "金额无效");}
      requireValue(next.isSettle === 0 || next.isSettle === 1, "结清状态无效");
      requireValue(next.paidAmount <= next.amount, "输入金额不能大于价格");
      next.unpaidAmount = next.isSettle ? 0 : Math.round((next.amount - next.paidAmount) * 100) / 100;
      if (next.typeId) {const type = repo.rows("scheduleType").find(row => String(row.id) === String(next.typeId));requireValue(type || existing && String(existing.typeId) === String(next.typeId), "档期类型不存在");next.typeName = type?.name || existing!.typeName;}
      if (next.servicePackageId) {const service = home.services.find(row => String(row.id) === String(next.servicePackageId));requireValue(service, "服务套餐不存在");next.servicePackageName = service!.name;}
      for (const [key, limit] of [["lat", 90], ["lon", 180]] as const) if (next[key] !== undefined && next[key] !== "") requireValue(Number.isFinite(Number(next[key])) && Math.abs(Number(next[key])) <= limit, "地点坐标无效");
      const pictures = String(next.remarkPic || "").split(",").filter(Boolean); requireValue(pictures.length <= 300, "备注图片过多");
      if ([0,5].includes(level) && pictures.some(url => !String(existing?.remarkPic || "").split(",").includes(url))) throw new ApiError(403, "SCHEDULE_MEDIA_PLAN_REQUIRED", "上传图片为VIP特权，请开通VIP后使用");
      for (const url of pictures) {const valid = await env.DB.prepare("SELECT id FROM uploads WHERE tenant_id=? AND status='complete' AND released_at IS NULL AND url=?").bind(tenant.id, url).first();requireValue(valid, "备注图片须来自本账号已确认的上传");}
      next.remarkPic = pictures.join(",");
      // 小程序直接修改客户字段后，不让旧的桌面客户关联覆盖刚保存的姓名/电话。
      if (input.customerName !== undefined || input.phone !== undefined) delete next.userCustomerInfos;
      result = present(repo.upsert("schedule", next));
    }
  }
  await commitDesktop(env, tenant, repo, stored, home);
  return result;
}

export async function publicScheduleEnabled(env: Env, homeId: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT business_settings FROM tenants WHERE id=?").bind(homeId).first<{business_settings: Row}>();
  return row?.business_settings?.["$settings"]?.[0]?.schedule?.isPublic === 1;
}

export async function publicSchedules(env: Env, homeId: string) {
  const tenant = (await env.DB.query<{name: string}>(
    "SELECT h.profile->>'name' name FROM tenants t JOIN home_settings h ON h.tenant_id=t.id WHERE t.id=$1 AND t.status='active' AND h.published=1", [homeId],
  )).results[0];
  if (!tenant || !await publicScheduleEnabled(env, homeId)) throw new ApiError(404, "SCHEDULE_NOT_PUBLIC", "档期尚未公开");
  const rows = await env.DB.query<{startTime: string; status: string; timeSlot: string}>(
    `SELECT to_char(to_timestamp(start_at) AT TIME ZONE 'Asia/Shanghai','YYYY-MM-DD HH24:MI:SS') "startTime",
      metadata->'legacy'->>'status' status, metadata->'legacy'->>'timeSlot' "timeSlot"
     FROM schedules WHERE tenant_id=$1 AND is_pending=0 AND start_at IS NOT NULL ORDER BY start_at,id`, [homeId],
  );
  const items = rows.results.map(row => ({startTime: row.startTime, status: ["confirmed", "reserved", "blocked"].includes(row.status) ? row.status : "confirmed", timeSlot: ["morning", "noon", "afternoon", "evening", "all-day", "specific"].includes(row.timeSlot) ? row.timeSlot : "specific"}));
  return {name: tenant.name || "", items};
}
