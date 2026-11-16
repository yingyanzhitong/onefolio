import {membershipPlans} from "./membership";

const membershipProductIds: Record<string, string> = {
  basic: "vip_air_12m",
  advanced: "vip_pro_12m",
  professional: "vip_max_12m",
};

export const storagePaymentProducts = [
  {productId: "storage_20g_1m", spaceGiB: 20, priceFen: 600},
  {productId: "storage_50g_1m", spaceGiB: 50, priceFen: 1400},
  {productId: "storage_100g_1m", spaceGiB: 100, priceFen: 2500},
  {productId: "storage_500g_1m", spaceGiB: 500, priceFen: 12000},
].map(item => ({...item, name: `增加${item.spaceGiB}G`, kind: "storage" as const, months: 1, plan: ""}));

export const paymentProducts = [
  ...membershipPlans.map(item => ({
    productId: membershipProductIds[item.plan], name: `${item.name}会员`,
    kind: "membership" as const, priceFen: item.price * 100,
    months: 12, spaceGiB: item.space, plan: item.plan,
  })),
  ...storagePaymentProducts,
];
