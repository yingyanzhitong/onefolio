import {
  membershipBenefits,
  membershipComparison,
  membershipPlans,
} from "../../src/domain/membership";

// 原版公开目录 /vhome/servicePack/list，2026-11-08 核对，价格单位为元/月。
export const desktopStoragePlans = [
  {id: 4, type: 2, size: 500, price: 120, unit: 1},
  {id: 3, type: 2, size: 100, price: 25, unit: 1},
  {id: 2, type: 2, size: 50, price: 14, unit: 1},
  {id: 1, type: 2, size: 20, price: 6, unit: 1},
];

// Preserve the original desktop renderer's catalog fields using the mini program's plans.
export const desktopMembershipPlans = membershipPlans.map((plan, index) => ({
  id: plan.id,
  name: plan.name,
  htMemberLevelPriceInfos: [
    { id: `${plan.plan}-year`, timeUnit: 0, price: plan.price },
  ],
  notesVo: Object.fromEntries([
    ["note1", plan.audience],
    ...membershipBenefits(plan).map((benefit, position) => [
      `note${position + 2}`,
      benefit.title,
    ]),
  ]),
  classifyPermissions: membershipComparison.map((group) => ({
    name: group.section,
    content: group.rows.map((row) => ({
      name: row.title,
      note: "note" in row ? row.note : "",
      desc1: typeof row.values[index] === "boolean"
        ? row.values[index] ? "打勾" : "打叉"
        : row.values[index],
      desc2: "",
    })),
  })),
}));
