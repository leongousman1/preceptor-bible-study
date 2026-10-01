import { createClientFromRequest } from 'npm:@base44/sdk@0.8.51';
import { reconcileByEmail } from "../../shared/whop.ts";
import { resolvePlan } from "../../shared/planPolicy.ts";

// checkEntitlement — returns trusted server-side entitlement state for the
// authenticated user. Supports reconciliation in both directions:
//   - Whop membership exists before Base44 account creation (link by email here)
//   - Base44 account exists before Whop membership activation (linked at webhook time)
// Never trusts any client-writable value; reads only the server-controlled
// WhopEntitlement record (admin-only writes via RLS).

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ entitled: false, reason: "unauthenticated" }, { status: 401 });

    // Admin operational access: admins manage the app and must never be locked
    // out by a missing/inactive Whop membership. This grants workspace entry
    // only; RLS still prevents admins from reading other users' private records.
    if (user.role === "admin") {
      return Response.json({
        entitled: true,
        plan: resolvePlan(null, user.role),
        status: "admin",
        membership_id: null,
        cancel_at_period_end: false,
        linked: true,
        reason: "admin",
      });
    }

    const E = base44.asServiceRole.entities.WhopEntitlement;

    // 1. Direct lookup by linked Base44 user id.
    let ents = await E.filter({ user_id: user.id });
    let ent = ents && ents[0] ? ents[0] : null;

    // 2. Reconciliation: an entitlement exists with the same email but user_id not
    //    yet linked (Whop membership created before the Base44 account). Link it now.
    if (!ent && user.email) {
      try {
        ent = await reconcileByEmail(base44, user.id, user.email);
        if (ent) console.log("[checkEntitlement] reconciled_by_email", { userId: user.id, membershipId: ent.whop_membership_id });
      } catch (e) {
        console.log("[checkEntitlement] reconcile_failed", { message: String((e && e.message) || e) });
      }
    }

    const entitled = !!(ent && ent.status === "active");
    return Response.json({
      entitled,
      plan: resolvePlan(ent, user.role),
      status: ent ? ent.status : null,
      membership_id: ent ? ent.whop_membership_id : null,
      cancel_at_period_end: ent ? !!ent.cancel_at_period_end : false,
      linked: ent ? !!ent.user_id : false,
      reason: entitled ? "active" : (ent ? ent.status : "no_entitlement"),
    });
  } catch (error) {
    console.log("[checkEntitlement] error", { message: String((error && error.message) || error) });
    return Response.json({ entitled: false, error: String((error && error.message) || error) }, { status: 500 });
  }
}