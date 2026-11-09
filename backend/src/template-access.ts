import type {TemplateCatalogItem} from "../../src/types/template";
import {ApiError, type Tenant} from "./types";
import {membershipHome} from "./membership";

export function requireTemplateAccess(tenant: Pick<Tenant, "home_json" | "plan">, template: TemplateCatalogItem) {
  const {memberStatus} = membershipHome(tenant);
  const level = memberStatus ?? {basic: 1, advanced: 2, professional: 3, team: 4}[tenant.plan];
  // 原版仅状态1至4可用付费模板，未开通0、到期5与SELF_MONTH状态6均不可用。
  if (template.memberLevelLimit > 0 && (![1, 2, 3, 4].includes(level) || level < template.memberLevelLimit))
    throw new ApiError(403, "TEMPLATE_PLAN_REQUIRED", template.memberLevelLimit >= 2
      ? "此模版为高级版及以上会员专享，请升级会员后使用"
      : "此模板为会员专享，请开通会员后使用");
}
