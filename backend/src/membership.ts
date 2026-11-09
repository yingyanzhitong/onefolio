import type {HomePage, Tenant} from "./types";

export function membershipHome(tenant: Pick<Tenant, "home_json" | "plan">) {
  const home = JSON.parse(tenant.home_json) as HomePage;
  if (home.membershipExpiresAt && Date.parse(home.membershipExpiresAt) <= Date.now() && ![0, 5].includes(home.memberStatus ?? 1))
    home.memberStatus = 5;
  return home;
}

export function hasActiveMembership(tenant: Pick<Tenant, "home_json" | "plan">) {
  const home = membershipHome(tenant);
  const level = home.memberStatus ?? ({basic: 1, advanced: 2, professional: 3, team: 4}[tenant.plan]);
  return ![0, 5].includes(level);
}
