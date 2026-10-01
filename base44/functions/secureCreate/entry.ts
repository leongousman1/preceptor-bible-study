import { createClientFromRequest } from 'npm:@base44/sdk@0.8.51';
import { resolvePlan, getServerLimit, PLAN } from "../../shared/planPolicy.ts";

// secureCreate — the authoritative trusted write boundary for capacity-sensitive
// user records. The client keeps its pre-checks for UX, but the actual create
// runs through here so a client that bypasses the UI cannot create over-limit
// records. Plan + count are resolved server-side from trusted sources only.

const ENTITY_NAME = {
  personalPrecept: 'PersonalPrecept',
  savedTrail: 'SavedTrail',
  personalSubject: 'PersonalSubject',
};

// Field allowlists — only these client-supplied fields pass through to create.
const ALLOWED_FIELDS = {
  personalPrecept: ['source_ref', 'target_ref', 'title', 'explanation', 'relationship_claim', 'contextual_justification', 'evidentiary_role', 'target_contribution', 'retrieval_origin', 'trigger', 'interpretive_confidence', 'source_interpretation', 'target_interpretation', 'subject_id', 'personal_subject_id', 'chain_id'],
  savedTrail: ['title', 'origin', 'current_ref', 'steps', 'subject_id', 'chain_id', 'origin_worldview_topic_id', 'origin_worldview_claim_id', 'last_opened_at'],
  personalSubject: ['title', 'normalized_title', 'anchor_ref', 'description'],
};

// Server-forced invariants: a personal precept is always created as a candidate
// (validation rigor preserved), a personal subject always active. Ignored client
// values for these fields.
const FORCED_FIELDS = {
  personalPrecept: { status: 'candidate' },
  personalSubject: { status: 'active' },
  savedTrail: {},
};

function pick(obj, fields) {
  const out = {};
  for (const f of fields) if (obj && obj[f] !== undefined) out[f] = obj[f];
  return out;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ ok: false, error: 'UNAUTHENTICATED' }, { status: 401 });

    const body = (await req.json().catch(() => ({}))) || {};
    const resource = body.resource;
    const data = body.data && typeof body.data === 'object' ? body.data : {};
    if (!ENTITY_NAME[resource]) return Response.json({ ok: false, error: 'UNKNOWN_RESOURCE', resource });

    // Resolve trusted plan from the admin-only WhopEntitlement record (service role).
    const WE = base44.asServiceRole.entities.WhopEntitlement;
    const ents = await WE.filter({ user_id: user.id });
    const ent = ents && ents[0] ? ents[0] : null;
    const plan = resolvePlan(ent, user.role);

    // Count CURRENT ACTIVE owner-authorized records. list() is RLS-scoped to the
    // authenticated user, so only this user's records are counted (owner isolation
    // is enforced by RLS, not by client input). Exclude soft-deleted (deleted_at).
    const Entity = base44.entities[ENTITY_NAME[resource]];
    const all = await Entity.list('-created_date', 1000);
    const count = (all || []).filter((r) => !r.deleted_at).length;

    const limit = getServerLimit(plan, resource);
    if (Number.isFinite(limit) && count >= limit) {
      return Response.json({
        ok: false,
        error: 'CAPACITY_LIMIT_REACHED',
        resource,
        current_count: count,
        limit,
        plan: plan || PLAN.EXPLORER,
      });
    }

    // Allowed — create as the authenticated user (created_by_id = user.id via RLS).
    const payload = { ...pick(data, ALLOWED_FIELDS[resource]), ...FORCED_FIELDS[resource] };
    const record = await Entity.create(payload);
    return Response.json({ ok: true, record, resource, plan });
  } catch (error) {
    return Response.json({ ok: false, error: 'CREATE_FAILED', message: String((error && error.message) || error) }, { status: 500 });
  }
}