import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const ALLOWED = new Set([
  'StudyNote',
  'StudyBookmark',
  'PersonalPrecept',
  'PersonalSubject',
  'SavedTrail',
  'SavedKnowledge',
  'StudyProfile',
]);

// Immutable / platform fields that must NEVER be restored from untrusted before_json.
const IMMUTABLE = new Set([
  'id',
  'created_by_id',
  'created_by',
  'created_date',
  'updated_date',
  'deleted_at',
  'deleted_by',
]);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const snapshotId = body.snapshot_id;
    if (!snapshotId) return Response.json({ error: 'snapshot_id required' }, { status: 400 });

    const snap = await base44.asServiceRole.entities.RecoverySnapshot.get(snapshotId);
    if (!snap) return Response.json({ error: 'snapshot not found' }, { status: 404 });
    if (!ALLOWED.has(snap.entity_type)) {
      return Response.json({ error: 'entity type not allowed' }, { status: 400 });
    }

    let before = null;
    try {
      before = snap.before_json ? JSON.parse(snap.before_json) : null;
    } catch (e) {
      before = null;
    }

    const Entity = base44.asServiceRole.entities[snap.entity_type];
    let existing = null;
    try {
      existing = await Entity.get(snap.original_id);
    } catch (e) {
      existing = null;
    }

    // Hard-deleted / missing record: do NOT silently create a new record with a
    // different id. Surface an explicit, non-restorable result.
    if (!existing) {
      return Response.json({
        status: 'hard_deleted_record_not_restorable',
        snapshot_id: snapshotId,
        entity_type: snap.entity_type,
        original_id: snap.original_id,
        mutation_id: snap.mutation_id,
      });
    }

    // Restore approved mutable fields from before_json onto the same existing
    // record. Never overwrite id / created_by_id / other immutable ownership.
    const patch = {};
    if (before && typeof before === 'object') {
      for (const k of Object.keys(before)) {
        if (IMMUTABLE.has(k)) continue;
        patch[k] = before[k];
      }
    }
    // Soft-deleted records are restored by clearing the deletion markers.
    patch.deleted_at = null;
    patch.deleted_by = null;

    await Entity.update(snap.original_id, patch);
    return Response.json({
      status: 'restored',
      entity_type: snap.entity_type,
      original_id: snap.original_id,
      mutation_id: snap.mutation_id,
      fields_restored: Object.keys(patch).filter((k) => k !== 'deleted_at' && k !== 'deleted_by'),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}