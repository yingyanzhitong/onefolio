import type {Env, HomePage, Tenant} from "./types";

export async function collaborationInfo(env: Env, tenant: Tenant) {
  const home = JSON.parse(tenant.home_json) as HomePage;
  const level = home.memberStatus ?? ({basic: 1, advanced: 2, professional: 3, team: 4}[tenant.plan]);
  const phones = await env.DB.prepare("SELECT phone FROM tenants WHERE id=? AND password_disabled=0 AND phone IS NOT NULL AND password_hash<>'' ORDER BY phone")
    .bind(tenant.id).all<{phone: string}>();
  return {eligible: tenant.plan !== "basic" && [2, 3, 4].includes(level), passwordPhones: phones.results.map(item => item.phone)};
}
