import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Central audited mutation gateway for all curated content.
// Authority: the ONLY application path that may mutate curated records.
// Runs as the service role (bypasses RLS) after authenticating the caller
// and verifying role === "admin". The editor id and role are taken from the
// authenticated session server-side — never trusted from the client payload.

const ALLOWED_FIELDS = {
  Subject: ['slug', 'title', 'overview', 'anchor_ref', 'aliases', 'related_subject_ids', 'status'],
  Precept: ['source_ref', 'target_ref', 'title', 'explanation', 'relationship_type', 'claim', 'justification', 'confidence', 'review_state', 'provenance', 'subject_id', 'chain_id', 'status'],
  PreceptChain: ['title', 'subject_id', 'anchor_ref', 'provenance', 'summary', 'steps'],
  StorylineEra: ['code', 'name', 'short_name', 'sequence', 'summary', 'framework_version', 'status'],
  PassageContextRecord: ['passage_ref', 'corpus', 'authority_scope', 'canonical_location', 'literary_context', 'historical_context', 'composition_context', 'covenant_context', 'storyline_era_id', 'storyline_significance', 'people', 'location', 'confidence', 'review_status', 'source_notes', 'framework_version', 'record_revision', 'secondary_relations'],
};

const ACTIONS = ['create', 'update', 'delete'];

// Strip built-ins so snapshots hold only the record's own fields + id.
function snap(rec) {
  if (!rec) return null;
  const { id, created_date, updated_date, created_by_id, created_by, ...data } = rec;
  return { id, data };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);

    // 1. Authenticate server-side.
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    // 2. Require trusted admin role.
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    // 3. Parse + validate payload.
    let body;
    try { body = await req.json(); } catch { return Response.json({ error: 'Invalid JSON body' }, { status: 400 }); }
    const { entity, action, recordId, data } = body || {};
    if (!ALLOWED_FIELDS[entity]) return Response.json({ error: 'Unknown curated entity' }, { status: 400 });
    if (!ACTIONS.includes(action)) return Response.json({ error: 'Invalid action' }, { status: 400 });
    if ((action === 'update' || action === 'delete') && !recordId) {
      return Response.json({ error: 'recordId required for update/delete' }, { status: 400 });
    }

    // 4. Allowlist writable fields.
    const fields = ALLOWED_FIELDS[entity];
    const clean = {};
    if (action !== 'delete' && data && typeof data === 'object') {
      for (const k of fields) {
        if (data[k] !== undefined) clean[k] = data[k];
      }
    }

    const svc = base44.asServiceRole.entities[entity];
    let before = null;
    let after = null;
    let resultId = recordId || null;

    try {
      // 5. Capture existing record before update/delete.
      if (action === 'update' || action === 'delete') {
        const existing = await svc.get(recordId);
        before = snap(existing);
      }
      // 6. Perform the mutation.
      if (action === 'create') {
        const created = await svc.create(clean);
        after = snap(created);
        resultId = created.id;
      } else if (action === 'update') {
        const updated = await svc.update(recordId, clean);
        after = snap(updated);
      } else if (action === 'delete') {
        await svc.delete(recordId);
        after = null;
      }
      // 7. Append audit record (applied).
      await base44.asServiceRole.entities.CuratedEdit.create({
        entity_type: entity,
        record_id: resultId,
        action,
        editor_id: user.id,
        ts: Date.now(),
        before,
        after,
        status: 'applied',
      });
      return Response.json({ ok: true, status: 'applied', action, entity, record_id: resultId, before, after });
    } catch (e) {
      // 7b. Append audit record (failed) so no mutation is unaudited.
      try {
        await base44.asServiceRole.entities.CuratedEdit.create({
          entity_type: entity,
          record_id: resultId,
          action,
          editor_id: user.id,
          ts: Date.now(),
          before,
          after: null,
          status: 'failed',
          error: String((e && e.message) || e),
        });
      } catch (_) { /* never let audit failure mask the original error */ }
      return Response.json({ error: String((e && e.message) || e), status: 'failed' }, { status: 500 });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}