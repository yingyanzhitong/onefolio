import {features} from "../config/features";
import type {HomePage} from "../types/home";

const allMembershipPlans = [
  {id: 1, plan: "basic", name: "初级版", audience: "适合兼职工作者", price: 199, space: 20, templates: 5, video: "仅外链", photos: "4万张", selection: "500张", delivery: "80张", devices: "2台", gradient: "linear-gradient(126deg, #F3F5F5 9%, #C9E5FF 84%)", color: "#27678C"},
  {id: 2, plan: "advanced", name: "高级版", audience: "适合全职工作者", price: 329, space: 40, templates: 10, video: "200M", photos: "8万张", selection: "1200张", delivery: "150张", devices: "5台", gradient: "linear-gradient(128deg, #FEE4B6 9%, #FDCD79 51%, #F8D48C 80%)", color: "#56381E"},
  {id: 3, plan: "professional", name: "专业版", audience: "适合品牌工作室", price: 499, space: 60, templates: 10, video: "500M", photos: "12万张", selection: "1500张", delivery: "200张", devices: "10台", gradient: "linear-gradient(115deg, #ED6670 34%, #EF767E 49%, #ED6670 69%)", color: "#FFFFFF"},
  {id: 4, plan: "team", name: "团队版", audience: "适合团队影楼", price: 999, space: 100, templates: 10, video: "800M", photos: "20万张", selection: "不限", delivery: "300张", devices: "不限", gradient: "linear-gradient(115deg, #1C2027 34%, #2E2E2E 49%, #0A0A0A 69%)", color: "#FFFFFF"},
] as const;

export const membershipPlans = allMembershipPlans.filter(item => item.id <= 3);

export type MembershipPlan = typeof allMembershipPlans[number];

export function membershipPlan(index: unknown) {
  const value = Number(index);
  return membershipPlans[Number.isInteger(value) && value >= 0 && value < membershipPlans.length ? value : 0];
}

export function membershipAction(currentPlan: string, status: number, selectedPlan: MembershipPlan) {
  if ([0, 5].includes(status)) return "立即开通";
  const currentIndex = allMembershipPlans.findIndex(item => item.plan === currentPlan);
  return selectedPlan.id > currentIndex + 1 ? "升级会员" : "立即续费";
}

export function membershipLabel(plan: string, home: Pick<HomePage, "memberStatus" | "membershipExpiresAt">) {
  const current = allMembershipPlans.find(item => item.plan === plan) || membershipPlans[0];
  const status = home.memberStatus ?? current.id;
  if (status === 0) return "您暂未开通会员";
  if (status === 5) return `${current.name}会员已过期`;
  const expiresAt = home.membershipExpiresAt;
  return expiresAt ? `${current.name}会员将于${expiresAt.slice(0, 10)}到期` : `${current.name}会员`;
}

export function membershipBenefits(plan: MembershipPlan) {
  return [
    {id: "app", title: "通用展示小程序", description: `可用于作品${plan.id > 1 ? "、套餐" : ""}展示，统一小程序名称和图标`},
    {id: "templates", title: plan.id === 1 ? "部分主页模板" : "全部主页模板", description: `可使用${plan.templates}套主页模板，一键装修排版`},
    {id: "storage", title: `存储空间：${plan.space}G`, description: `支持压缩上传，预计可存储${plan.photos}图片（可扩容）`},
    {id: "video", title: "作品高清视频", description: plan.id === 1 ? "支持外链视频号视频" : `每个作品支持${plan.video}高清视频上传`},
    {id: "selection", title: "在线选片", description: `支持在线选片，单项目底片${plan.selection === "不限" ? "数量不限" : `${plan.selection}以内`}`},
    {id: "delivery", title: "精修交付", description: `单项目精修片${plan.delivery}以内`},
    ...(plan.id > 1 ? [{id: "packages", title: "上架套餐", description: "展示服务内容、价格与套餐详情"}, {id: "booking", title: "线上预约", description: "结合档期管理安排预约"}] : []),
    {id: "schedule", title: "档期管理", description: "创建档期，管理费用明细、图片备注"},
    {id: "customers", title: "客户管理", description: "管理客户资料、会员等级和渠道来源"},
    {id: "visitors", title: "访客足迹", description: "查看访问记录，手机号需访客主动授权"},
    {id: "desktop", title: "电脑大屏展示", description: "大屏展示作品，方便线下沟通"},
    {id: "official", title: "关联公众号", description: "通过公众号访问作品小程序"},
    {id: "code", title: "小程序码、实体码展牌", description: "生成主页名片，用于传单、海报和扫码访问"},
    ...(plan.id > 2 ? [{id: "team", title: "子账号协作", description: plan.id === 3 ? "2个协作账号" : "5个协作账号，可扩充"}] : []),
  ].filter(item => !["official", "code"].includes(item.id) && (features.onlineBooking || item.id !== "booking"));
}

export const membershipComparison = [
  {section: "主页展示", rows: [
    {title: "通用小程序", note: "统一名称和图标", values: [true, true, true, true]},
    {title: "专属小程序", note: "自定义名称和图标", values: [false, false, true, true]},
    {title: "主页装修模板", values: membershipPlans.map(item => `${item.templates}套`)},
    {title: "作品集展示", values: ["小程序", "小程序/网站", "小程序/网站", "小程序/网站"]},
    {title: "作品高清视频", values: membershipPlans.map(item => item.video)},
    {title: "动态视频封面", values: [false, false, true, true]},
    {title: "存储空间", values: membershipPlans.map(item => `${item.space}G`)},
    {title: "预计存储图片", values: membershipPlans.map(item => item.photos)},
    {title: "隐藏技术支持", values: [false, false, false, true]},
  ]},
  {section: "经营管理", rows: [
    {title: "子账号协作", values: [false, false, "2个", "5个"]},
    {title: "上架套餐", values: [false, true, true, true]},
    ...(features.onlineBooking ? [{title: "线上预约", values: [false, true, true, true]}] : []),
    {title: "在线选片", note: "单项目底片数量", values: membershipPlans.map(item => item.selection)},
    {title: "精修交付", note: "单项目精修片数量", values: membershipPlans.map(item => item.delivery)},
    {title: "档期管理", values: [true, true, true, true]},
    {title: "客户管理", values: [true, true, true, true]},
    {title: "多设备管理", values: membershipPlans.map(item => item.devices)},
  ]},
  {section: "其它权益", rows: [
    {title: "专人代认证备案", values: [false, false, false, true]},
    {title: "访客足迹", values: [true, true, true, true]},
    {title: "二维码名片", values: [true, true, true, true]},
    {title: "关联公众号", values: [true, true, true, true]},
  ]},
].map(group => ({...group, rows: group.rows
  .filter(row => !["专属小程序", "专人代认证备案", "二维码名片", "关联公众号", "实体码展牌", "购买实体相册"].includes(row.title))
  .map(row => ({...row, values: row.values.slice(0, membershipPlans.length)}))}));
