// Server-side plan resolution. Maps the trusted, admin-only WhopEntitlement
// record to an internal plan identifier used for capacity. The client never
// resolves this itself — it consumes the `plan` string returned by
// checkEntitlement, so a client-writable value can never grant capacity.

export const PLAN = {
  EXPLORER: "EXPLORER",
  SCRIPTURE_BUILDER: "SCRIPTURE_BUILDER",
  FOUNDING_SCRIPTURE_BUILDER: "FOUNDING_SCRIPTURE_BUILDER",
} as const;

// Configure these with the real Whop plan/product ids once the products are
// live in Whop. Left empty so an unmapped active membership defaults to the
// limited Explorer tier — the safest default (never silently grants unlimited
// capacity). Founding = lifetime Scripture Builder.
const BUILDER_PLAN_IDS: string[] = [];
const FOUNDING_PLAN_IDS: string[] = [];
const BUILDER_PRODUCT_IDS: string[] = [];
const FOUNDING_PRODUCT_IDS: string[] = [];

const includes = (list: string[], v: string | null | undefined) =>
  !!v && list.includes(v);

// resolvePlan — derives the internal plan from the trusted entitlement record
// and user role. Returns null for non-entitled users (the gate blocks them).
export function resolvePlan(
  ent: { status: string; whop_plan_id?: string | null; whop_product_id?: string | null } | null,
  role: string
): string | null {
  // Admins manage the app — unlimited Core capacity for operations. This grants
  // capacity only; RLS still prevents admins from reading other users' records.
  if (role === "admin") return PLAN.FOUNDING_SCRIPTURE_BUILDER;
  if (!ent || ent.status !== "active") return null;
  if (includes(FOUNDING_PLAN_IDS, ent.whop_plan_id) || includes(FOUNDING_PRODUCT_IDS, ent.whop_product_id))
    return PLAN.FOUNDING_SCRIPTURE_BUILDER;
  if (includes(BUILDER_PLAN_IDS, ent.whop_plan_id) || includes(BUILDER_PRODUCT_IDS, ent.whop_product_id))
    return PLAN.SCRIPTURE_BUILDER;
  return PLAN.EXPLORER;
}