// Client-side centralized capacity policy. The plan value comes ONLY from the
// trusted checkEntitlement verdict (EntitlementContext) — never from a
// client-writable source. Limits are launch-test values, not business doctrine.
// Scripture Builder and Founding Scripture Builder both get unlimited Core
// capacity; Explorer is quantity/persistence-limited only.

export const PLAN = {
  EXPLORER: 'EXPLORER',
  SCRIPTURE_BUILDER: 'SCRIPTURE_BUILDER',
  FOUNDING_SCRIPTURE_BUILDER: 'FOUNDING_SCRIPTURE_BUILDER',
};

export const RESOURCES = {
  PERSONAL_PRECEPT: 'personalPrecept',
  SAVED_TRAIL: 'savedTrail',
  PERSONAL_SUBJECT: 'personalSubject',
};

// Launch-test Explorer limits. Paid tiers are unlimited.
const EXPLORER_LIMITS = {
  personalPrecept: 25,
  savedTrail: 3,
  personalSubject: 5,
};

const isPaid = (plan) =>
  plan === PLAN.SCRIPTURE_BUILDER || plan === PLAN.FOUNDING_SCRIPTURE_BUILDER;

export function getLimit(plan, resource) {
  if (!plan || plan === PLAN.EXPLORER) return EXPLORER_LIMITS[resource] ?? 0;
  return Infinity;
}

export function isUnlimited(plan, resource) {
  return !Number.isFinite(getLimit(plan, resource));
}

export function canCreate(plan, resource, count) {
  if (isPaid(plan)) return true;
  return count < getLimit(plan, resource);
}

// Friendly copy for the upgrade prompt. {n} is replaced with the configured limit.
export const RESOURCE_META = {
  personalPrecept: {
    label: 'Scripture connections',
    upgrade: "You've built {n} Scripture connections. Upgrade to Scripture Builder to keep building your Scripture knowledge system.",
  },
  savedTrail: {
    label: 'Study Trails',
    upgrade: "You've saved {n} Study Trails. Upgrade to Scripture Builder to keep building your Scripture knowledge system.",
  },
  personalSubject: {
    label: 'Personal Subjects',
    upgrade: "You've created {n} Personal Subjects. Upgrade to Scripture Builder to keep building your Scripture knowledge system.",
  },
};

// Upgrade/manage URL — configure when the real Whop upgrade path is live.
// Empty until then (we never hardcode a fake checkout). Reused by AccessRequired.
export const UPGRADE_URL = '';

// Reading Reward — launch-test hypotheses, not permanent business doctrine.
// Single canonical source for threshold + reward amount (do not scatter 90/20).
// Reward: one $20 annual renewal credit per membership year at >=90% completion;
// non-transferable, not cash, not stackable with Founding/lifetime.
export const READING_REWARD_THRESHOLD = 90;
export const READING_REWARD_AMOUNT = 20;