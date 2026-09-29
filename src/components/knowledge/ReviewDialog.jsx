import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useStudy } from '@/lib/StudyContext';
import { useToast } from '@/components/ui/use-toast';

const CONFIDENCE = ['Textually Explicit', 'Strongly Supported', 'Reasonable', 'Tentative', 'Open Question'];
const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';
const LABEL = 'text-[12px] uppercase tracking-[0.16em] text-ink-muted';
const btnGold = 'h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none';
const btnOutline = 'h-10 px-4 rounded-lg border border-hairline text-sm text-ink-muted hover:text-ink';

// Retain & Reuse: recall (hidden) -> reveal saved answer -> correct/recalibrate.
export default function ReviewDialog({ knowledgeId, onClose }) {
  const { state, actions } = useStudy();
  const k = (state.savedKnowledge || []).find((x) => x.id === knowledgeId);
  const { toast } = useToast();
  const [recall, setRecall] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [correction, setCorrection] = useState('');
  const [revisedConf, setRevisedConf] = useState(k?.interpretive_confidence || 'Reasonable');
  const [revisedConclusion, setRevisedConclusion] = useState(k?.conclusion || '');
  const [saving, setSaving] = useState(false);

  if (!k) return null;

  const reveal = () => { setRevealed(true); actions.revealKnowledge(k.id); };
  const recordReview = async () => {
    setSaving(true);
    await actions.reviewKnowledge(k.id, { recallText: recall.trim() });
    setSaving(false);
    onClose();
  };
  const saveCorrection = async () => {
    setSaving(true);
    await actions.correctKnowledge(k.id, {
      correction: correction.trim(),
      revisedConfidence: revisedConf,
      revisedConclusion: revisedConclusion.trim() || k.conclusion,
    });
    setSaving(false);
    toast({ title: 'Recalibration saved' });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto bg-surface border-hairline text-ink">
        <DialogHeader>
          <DialogTitle className="font-display text-gold">{k.title}</DialogTitle>
        </DialogHeader>
        <div className="text-xs text-ink-muted">{k.origin_ref} · {k.interpretive_confidence} · provenance: {k.provenance}</div>

        {!revealed ? (
          <div className="space-y-3">
            <div className="text-sm font-semibold text-ink">Recall: explain this from memory before revealing</div>
            <textarea value={recall} onChange={(e) => setRecall(e.target.value)} rows={5} placeholder="Write what you remember — the conclusion and its evidence" aria-label="Recall" className={`${FIELD} py-2`} />
            <div className="flex gap-2">
              <button onClick={reveal} disabled={!recall.trim()} className={btnGold}>Reveal saved answer</button>
              <button onClick={recordReview} disabled={saving} className={btnOutline}>Mark reviewed</button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-gold/50 bg-gold-muted p-3 space-y-1.5">
              <div className="text-[12px] uppercase tracking-[0.16em] text-gold">Saved conclusion</div>
              <p className="font-body text-sm text-ink">{k.conclusion}</p>
              {k.evidence_refs?.length > 0 && <div className="text-xs text-ink-muted">Evidence: {k.evidence_refs.join(', ')}</div>}
              <div className="text-[12px] uppercase tracking-[0.16em] text-gold pt-1">Saved interpretation</div>
              <p className="font-body text-sm text-ink">{k.interpretation}</p>
              <div className="text-xs text-ink-muted">Confidence: {k.interpretive_confidence}</div>
            </div>
            {k.connection_links?.length > 0 && (
              <div className="text-xs text-ink-muted">Connections: {k.connection_links.map((c) => `${c.source_ref}→${c.target_ref} (${c.state})`).join('; ')}</div>
            )}
            {k.versions?.length > 0 && <div className="text-xs text-ink-muted">Prior versions: {k.versions.length}</div>}

            <div className="space-y-2 border-t border-hairline pt-3">
              <div className="text-sm font-semibold text-ink">Correct / recalibrate (optional)</div>
              <textarea value={correction} onChange={(e) => setCorrection(e.target.value)} rows={3} placeholder="What needs revising?" aria-label="Correction" className={`${FIELD} py-2`} />
              <label className={LABEL}>Revised confidence</label>
              <select value={revisedConf} onChange={(e) => setRevisedConf(e.target.value)} className={`${FIELD} h-10`}>
                {CONFIDENCE.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <label className={LABEL}>Revised conclusion (optional)</label>
              <textarea value={revisedConclusion} onChange={(e) => setRevisedConclusion(e.target.value)} rows={2} className={`${FIELD} py-2`} />
              <div className="flex gap-2">
                <button onClick={saveCorrection} disabled={saving} className={btnGold}>{saving ? 'Saving…' : 'Save recalibration'}</button>
                <button onClick={onClose} disabled={saving} className={btnOutline}>Close</button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}