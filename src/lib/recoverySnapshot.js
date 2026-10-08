// Centralized recovery-snapshot helper for Builder-native disaster recovery.
// Writes an append-only RecoverySnapshot capturing a record's persisted
// "before" state immediately before a destructive/explicit mutation.
// Snapshots are private user data (owner-create/owner-read; no owner update/delete).

import { base44 } from '@/api/base44Client';

const THROTTLE_MS = 10 * 60 * 1000; // ~one recovery snapshot per 10 minutes per key
const lastSnapshot = new Map(); // throttle key -> last snapshot ts (session)

export function genMutationId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

// Strip immutable/platform metadata so snapshots only carry mutable prior state.
function sanitize(record) {
  if (!record || typeof record !== 'object') return null;
  const { id, created_date, updated_date, created_by_id, created_by, ...rest } = record;
  return rest;
}

// Capture a recovery snapshot of the persisted before-state. Returns the created
// record, or null on failure. Callers MUST treat null as failure for deletes.
export async function captureBefore({ entityType, record, operation, mutationId, userId, checkpointId = null }) {
  if (!record || !userId) return null;
  const before = sanitize(record);
  try {
    return await base44.entities.RecoverySnapshot.create({
      entity_type: entityType,
      original_id: record.id,
      owner_id: record.created_by_id || userId,
      operation,
      before_json: JSON.stringify(before),
      mutation_id: mutationId || genMutationId(),
      created_at: Date.now(),
      checkpoint_id: checkpointId,
    });
  } catch (e) {
    console.error('RecoverySnapshot create failed:', e);
    return null;
  }
}

// Throttled capture for high-frequency paths (StudyNote autosave, StudyProfile
// persistence). Returns 'snapshot' | 'throttled' | 'failed'.
/** @param {{ entityType: string, record: any, operation: string, mutationId?: string, userId: any, key: string }} options */
export async function captureBeforeThrottled({ entityType, record, operation, mutationId, userId, key }) {
  const now = Date.now();
  const last = lastSnapshot.get(key) || 0;
  if (now - last < THROTTLE_MS) return 'throttled';
  const rec = await captureBefore({ entityType, record, operation, mutationId, userId });
  if (rec) lastSnapshot.set(key, now);
  return rec ? 'snapshot' : 'failed';
}