// Shared Whop entitlement helpers used by whopWebhook + checkEntitlement.
// Server-side only (imported from base44/functions/*, never from src/).

// Extract membership fields from a Whop event `data` object, handling both the
// nested (default v1) and flat (beta) payload shapes.
export function extractMembership(data) {
  if (!data || typeof data !== "object") return null;
  const user = data.user && typeof data.user === "object" ? data.user : null;
  const product = data.product && typeof data.product === "object" ? data.product : null;
  const plan = data.plan && typeof data.plan === "object" ? data.plan : null;
  return {
    membershipId: data.id || null,
    whopUserId: (user && user.id) || data.user_id || null,
    email: (user && user.email) || data.email || null,
    productId: (product && product.id) || data.product_id || null,
    planId: (plan && plan.id) || data.plan_id || null,
    status: typeof data.status === "string" ? data.status : null,
    cancelAtPeriodEnd: !!data.cancel_at_period_end,
  };
}

// Map a Whop membership status to our entitlement status. Only "active" grants access;
// cancel_at_period_end does NOT change this (access remains while status is active).
export function mapStatus(whopStatus) {
  return whopStatus === "active" ? "active" : "inactive";
}

// Link a Base44 user by email (initial reconciliation). Returns the user id or null.
export async function findUserByEmail(base44, email) {
  if (!email) return null;
  try {
    const users = await base44.asServiceRole.entities.User.filter({ email });
    return users && users[0] ? users[0].id : null;
  } catch (e) {
    console.log("[whop] user lookup failed", { message: String((e && e.message) || e) });
    return null;
  }
}

// Upsert entitlement for a membership with out-of-order protection.
// evt: { membershipId, whopUserId, email, productId, planId, status, cancelAtPeriodEnd, eventId, eventTs }
// Returns { record, stale } — stale=true means an older event was ignored.
export async function upsertEntitlement(base44, evt) {
  const E = base44.asServiceRole.entities.WhopEntitlement;
  const existing = await E.filter({ whop_membership_id: evt.membershipId });
  const rec = existing && existing[0] ? existing[0] : null;

  // Out-of-order protection: a stale older event must not overwrite a newer state.
  if (rec && rec.latest_event_ts && evt.eventTs && evt.eventTs < rec.latest_event_ts) {
    return { record: rec, stale: true };
  }

  // Link Base44 user by email if not already linked (initial reconciliation at webhook time).
  let userId = (rec && rec.user_id) || null;
  if (!userId && evt.email) userId = await findUserByEmail(base44, evt.email);

  const payload = {
    user_id: userId,
    whop_user_id: evt.whopUserId,
    whop_membership_id: evt.membershipId,
    whop_product_id: evt.productId,
    whop_plan_id: evt.planId,
    email: evt.email || (rec && rec.email) || null,
    status: mapStatus(evt.status),
    cancel_at_period_end: evt.cancelAtPeriodEnd,
    latest_event_id: evt.eventId,
    latest_event_ts: evt.eventTs,
  };

  if (rec) {
    const updated = await E.update(rec.id, payload);
    return { record: updated, stale: false };
  }
  const created = await E.create(payload);
  return { record: created, stale: false };
}

// Reconciliation from checkEntitlement: link an unlinked entitlement to a Base44 user by email.
// Handles "Whop membership exists before Base44 account creation".
// Returns the linked entitlement record, or null.
export async function reconcileByEmail(base44, userId, email) {
  if (!email) return null;
  const E = base44.asServiceRole.entities.WhopEntitlement;
  const byEmail = await E.filter({ email });
  const unlinked = (byEmail || []).find((e) => !e.user_id);
  if (!unlinked) return null;
  return await E.update(unlinked.id, { user_id: userId });
}