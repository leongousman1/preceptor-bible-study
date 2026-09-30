import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const ENTITIES = [
  'StudyNote',
  'StudyBookmark',
  'PersonalPrecept',
  'PersonalSubject',
  'SavedTrail',
  'SavedKnowledge',
  'StudyProfile',
];

function genId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    // Scoped/test mode: only checkpoint records owned by this user id.
    const scopeUserId = typeof body.user_id === 'string' ? body.user_id : null;
    const entityFilter = Array.isArray(body.entities)
      ? body.entities.filter((e) => ENTITIES.includes(e))
      : ENTITIES;
    const limit = typeof body.limit === 'number' && body.limit > 0 ? Math.min(body.limit, 500) : 50;
    const checkpointId = 'cp-' + genId();

    const counts = {};
    for (const name of entityFilter) {
      const Entity = base44.asServiceRole.entities[name];
      const filter = scopeUserId ? { created_by_id: scopeUserId } : {};
      const records = await Entity.filter(filter, '-created_date', limit);
      let n = 0;
      for (const r of records) {
        let before = { ...r };
        delete before.id;
        delete before.created_date;
        delete before.updated_date;
        delete before.created_by_id;
        delete before.created_by;
        await base44.asServiceRole.entities.RecoverySnapshot.create({
          entity_type: name,
          original_id: r.id,
          owner_id: r.created_by_id || scopeUserId || user.id,
          operation: 'checkpoint',
          before_json: JSON.stringify(before),
          mutation_id: 'cp-' + checkpointId + '-' + r.id,
          created_at: Date.now(),
          checkpoint_id: checkpointId,
        });
        n++;
      }
      counts[name] = n;
    }

    return Response.json({ status: 'ok', checkpoint_id: checkpointId, counts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}