import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

// Read-only hooks over curated Worldview content (public read).
// Browsing these never mutates the Study Trail — only the explicit
// Start Study / open-in-Reader actions touch the existing study layer.

export function useTopics() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let c = false;
    base44.entities.WorldviewTopic.list()
      .then((r) => { if (!c) setItems(r.filter((t) => t.status !== 'archived').sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))); })
      .catch(() => {})
      .finally(() => { if (!c) setLoading(false); });
    return () => { c = true; };
  }, []);
  return { items, loading };
}

export function useClaims(topicId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!topicId) { setItems([]); setLoading(false); return; }
    let c = false; setLoading(true);
    base44.entities.WorldviewClaim.list()
      .then((r) => { if (!c) setItems(r.filter((x) => x.worldview_topic_id === topicId && x.status !== 'archived').sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))); })
      .catch(() => {})
      .finally(() => { if (!c) setLoading(false); });
    return () => { c = true; };
  }, [topicId]);
  return { items, loading };
}

export function useEvidence(claimId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!claimId) { setItems([]); setLoading(false); return; }
    let c = false; setLoading(true);
    base44.entities.WorldviewEvidence.list()
      .then((r) => { if (!c) setItems(r.filter((x) => x.worldview_claim_id === claimId).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))); })
      .catch(() => {})
      .finally(() => { if (!c) setLoading(false); });
    return () => { c = true; };
  }, [claimId]);
  return { items, loading };
}

// Owner-scoped per-user evaluation of one evidence record.
// Stored on WorldviewEvidenceEvaluation — never on the curated evidence.
export function useMyEvaluation(evidenceId) {
  const [rec, setRec] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!evidenceId) { setRec(null); setLoading(false); return; }
    let c = false; setLoading(true);
    base44.entities.WorldviewEvidenceEvaluation.filter({ worldview_evidence_id: evidenceId })
      .then((r) => { if (!c) setRec(r[0] || null); })
      .catch(() => {})
      .finally(() => { if (!c) setLoading(false); });
    return () => { c = true; };
  }, [evidenceId]);
  const save = async (patch) => {
    if (!evidenceId) return;
    setSaving(true);
    try {
      if (rec) {
        const u = await base44.entities.WorldviewEvidenceEvaluation.update(rec.id, patch);
        setRec(u);
      } else {
        const created = await base44.entities.WorldviewEvidenceEvaluation.create({ worldview_evidence_id: evidenceId, ...patch });
        setRec(created);
      }
    } catch (e) { console.error('Evaluation save failed:', e); }
    finally { setSaving(false); }
  };
  return { rec, loading, saving, save };
}