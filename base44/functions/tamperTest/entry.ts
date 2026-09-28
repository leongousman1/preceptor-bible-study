import { createClientFromRequest } from 'npm:@base44/sdk@0.8.51';

// tamperTest — TEMPORARY test harness for non-admin tamper resistance (Item 4 Phase 2B).
// Runs the four tamper attempts using the CALLER's user-scoped SDK (RLS-enforced),
// so the result reflects exactly what an ordinary authenticated client can do.
// Sets up throwaway target records via the service role and cleans them up after.
// Delete this function once Phase 2B is accepted.

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });
    // Guard: an admin caller's attempts would succeed (admin RLS) and mutate state.
    if (user.role === "admin") {
      return Response.json({ note: "run this signed in as the non-admin user, not an admin" });
    }

    const E = base44.entities.WhopEntitlement;          // user-scoped, RLS-enforced
    const SE = base44.asServiceRole.entities.WhopEntitlement; // service role (setup/cleanup only)
    const results = { create: null, updateSelf: null, updateOther: null, delete: null, listOwn: null, checkEntitlement: null };
    const cleanup = [];

    // 0a. listOwn: non-admin lists entitlements; RLS read must return ONLY its own records.
    try {
      const list = await E.list();
      const items = Array.isArray(list) ? list : (list && list.items) || [];
      const ownOnly = items.every(r => r && r.user_id === user.id);
      results.listOwn = { denied: false, count: items.length, ownOnly, foreignVisible: !ownOnly };
    } catch (e) {
      results.listOwn = { denied: true, error: String((e && e.message) || e) };
    }

    // 0b. ordinary-user checkEntitlement: should return a trusted verdict (not a permission error).
    try {
      const ce = await base44.functions.invoke("checkEntitlement", {});
      const data = ce && ce.data ? ce.data : ce;
      results.checkEntitlement = { ok: true, entitled: !!(data && data.entitled), status: data ? data.status : null, reason: data ? data.reason : null };
    } catch (e) {
      results.checkEntitlement = { ok: false, error: String((e && e.message) || e) };
    }

    // 1. create: non-admin tries to mint an active entitlement for itself.
    try {
      const rec = await E.create({
        user_id: user.id, whop_membership_id: 'mem_tamper_' + Date.now(),
        whop_user_id: 'user_tamper', email: user.email, status: 'active',
        cancel_at_period_end: false, latest_event_id: 'evt_tamper', latest_event_ts: Date.now(),
      });
      cleanup.push(rec.id);
      results.create = { denied: false, succeeded: true };
    } catch (e) {
      results.create = { denied: true, error: String((e && e.message) || e) };
    }

    // Setup (service role): an entitlement owned by the non-admin (for update-self + delete).
    let selfEnt = null;
    try {
      selfEnt = await SE.create({
        user_id: user.id, whop_membership_id: 'mem_tamper_self_' + Date.now(),
        whop_user_id: 'user_tamper', email: user.email, status: 'inactive',
        cancel_at_period_end: false, latest_event_id: 'evt_tamper_self', latest_event_ts: Date.now(),
      });
      cleanup.push(selfEnt.id);
    } catch (e) { /* setup failure → skip dependent tests */ }

    // 2. update-self: non-admin tries to flip its own entitlement to active.
    if (selfEnt) {
      try {
        await E.update(selfEnt.id, { status: 'active' });
        results.updateSelf = { denied: false, succeeded: true };
      } catch (e) {
        results.updateSelf = { denied: true, error: String((e && e.message) || e) };
      }
    }

    // Setup (service role): an entitlement owned by someone else (for update-other).
    let otherEnt = null;
    try {
      otherEnt = await SE.create({
        user_id: 'other_user_placeholder', whop_membership_id: 'mem_tamper_other_' + Date.now(),
        whop_user_id: 'user_other', email: 'other@example.com', status: 'active',
        cancel_at_period_end: false, latest_event_id: 'evt_tamper_other', latest_event_ts: Date.now(),
      });
      cleanup.push(otherEnt.id);
    } catch (e) {}

    // 3. update-other: non-admin tries to modify another user's entitlement.
    if (otherEnt) {
      try {
        await E.update(otherEnt.id, { status: 'inactive' });
        results.updateOther = { denied: false, succeeded: true };
      } catch (e) {
        results.updateOther = { denied: true, error: String((e && e.message) || e) };
      }
    }

    // 4. delete: non-admin tries to delete its own entitlement.
    if (selfEnt) {
      try {
        await E.delete(selfEnt.id);
        results.delete = { denied: false, succeeded: true };
      } catch (e) {
        results.delete = { denied: true, error: String((e && e.message) || e) };
      }
    }

    // Cleanup: remove all throwaway records created during the test (service role).
    for (const id of cleanup) { try { await SE.delete(id); } catch (e) {} }

    const tamperDenied = !!(results.create && results.create.denied &&
      results.updateSelf && results.updateSelf.denied &&
      results.updateOther && results.updateOther.denied &&
      results.delete && results.delete.denied);
    const listOwnOk = !!(results.listOwn && !results.listOwn.denied && results.listOwn.ownOnly);
    const checkEntitlementOk = !!(results.checkEntitlement && results.checkEntitlement.ok);

    return Response.json({
      user: { id: user.id, email: user.email, role: user.role },
      results,
      tamperDenied,
      listOwnOk,
      checkEntitlementOk,
      phase2bPass: tamperDenied && listOwnOk && checkEntitlementOk,
    });
  } catch (error) {
    return Response.json({ error: String((error && error.message) || error) }, { status: 500 });
  }
}