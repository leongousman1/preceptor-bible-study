import React, { useState, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';
const AREA = `${FIELD} py-2`;
const LABEL = 'text-[12px] uppercase tracking-[0.16em] text-ink-muted';
const CONFIDENCE = ['Textually Explicit', 'Strongly Supported', 'Reasonable', 'Tentative', 'Open Question'];
const STATUSES = ['candidate', 'under_review', 'validated', 'rejected', 'uncertain', 'superseded', 'active', 'retired'];

export default function EditPreceptDialog({ precept }) {
  const { actions } = useStudy();
  const { subjects } = useCurated();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setF({
        explanation: precept.explanation || '',
        relationship_claim: precept.relationship_claim || '',
        contextual_justification: precept.contextual_justification || '',
        evidentiary_role: precept.evidentiary_role || '',
        interpretive_confidence: precept.interpretive_confidence || '',
        source_interpretation: precept.source_interpretation || '',
        target_interpretation: precept.target_interpretation || '',
        subject_id: precept.subject_id || '',
        status: precept.status || 'candidate',
      });
      setError('');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const validate = () => {
    if (f.status === 'validated') {
      const missing = [];
      if (!f.relationship_claim.trim()) missing.push('relationship claim');
      if (!f.contextual_justification.trim()) missing.push('contextual justification');
      if (!f.evidentiary_role.trim()) missing.push('evidentiary role');
      if (!f.interpretive_confidence) missing.push('interpretive confidence');
      if (!f.source_interpretation.trim()) missing.push('source interpretation');
      if (!f.target_interpretation.trim()) missing.push('target interpretation');
      if (missing.length) return `To mark validated, supply: ${missing.join(', ')}.`;
    }
    return '';
  };

  const save = () => {
    const v = validate();
    if (v) { setError(v); return; }
    actions.updatePrecept(precept.id, {
      explanation: f.explanation.trim(),
      relationship_claim: f.relationship_claim.trim(),
      contextual_justification: f.contextual_justification.trim(),
      evidentiary_role: f.evidentiary_role.trim(),
      interpretive_confidence: f.interpretive_confidence || null,
      source_interpretation: f.source_interpretation.trim(),
      target_interpretation: f.target_interpretation.trim(),
      subject_id: f.subject_id || null,
      status: f.status,
    });
    setOpen(false);
  };

  const showReviewQ = f.status === 'under_review' || f.status === 'validated';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button onClick={() => setOpen(true)} className="h-10 px-3 rounded-lg border border-hairline text-ink-muted hover:text-gold text-sm flex items-center gap-1.5">
        <Pencil className="w-4 h-4" /> Edit
      </button>
      <DialogContent className="bg-surface border-hairline text-ink max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Edit personal precept</DialogTitle>
          <p className="text-sm text-ink-muted">{precept.source_ref} → {precept.target_ref}</p>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className={LABEL}>Relationship claim</label>
            <input value={f.relationship_claim || ''} onChange={set('relationship_claim')} placeholder="The propositional claim this connection makes" aria-label="Relationship claim" className={`${FIELD} h-11 mt-1`} />
          </div>
          <div>
            <label className={LABEL}>Explanation / notes</label>
            <textarea value={f.explanation || ''} onChange={set('explanation')} rows={2} placeholder="Free-text notes" aria-label="Explanation" className={`${AREA} mt-1`} />
          </div>
          <div>
            <label className={LABEL}>Contextual justification</label>
            <textarea value={f.contextual_justification || ''} onChange={set('contextual_justification')} rows={3} placeholder="Why the claim holds in context" aria-label="Contextual justification" className={`${AREA} mt-1`} />
          </div>
          <div>
            <label className={LABEL}>Evidentiary role</label>
            <input value={f.evidentiary_role || ''} onChange={set('evidentiary_role')} placeholder="How the target verse functions as evidence" aria-label="Evidentiary role" className={`${FIELD} h-11 mt-1`} />
          </div>
          <div>
            <label className={LABEL}>Source passage interpretation</label>
            <textarea value={f.source_interpretation || ''} onChange={set('source_interpretation')} rows={3} placeholder="What does the source passage mean in its own local context?" aria-label="Source passage interpretation" className={`${AREA} mt-1`} />
          </div>
          <div>
            <label className={LABEL}>Target passage interpretation</label>
            <textarea value={f.target_interpretation || ''} onChange={set('target_interpretation')} rows={3} placeholder="What does the target passage mean in its own local context?" aria-label="Target passage interpretation" className={`${AREA} mt-1`} />
          </div>
          <div>
            <label className={LABEL}>Interpretive confidence</label>
            <select value={f.interpretive_confidence || ''} onChange={set('interpretive_confidence')} className={`${FIELD} h-11 mt-1`} aria-label="Interpretive confidence">
              <option value="">— select —</option>
              {CONFIDENCE.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Subject (optional)</label>
            <select value={f.subject_id || ''} onChange={set('subject_id')} className={`${FIELD} h-11 mt-1`} aria-label="Subject (optional)">
              <option value="">No subject</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
            <p className="text-[12px] text-ink-muted mt-1">A Scripture connection does not need a Subject to be saved.</p>
          </div>
          <div>
            <label className={LABEL}>Status</label>
            <select value={f.status || 'candidate'} onChange={set('status')} className={`${FIELD} h-11 mt-1`} aria-label="Status">
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          {showReviewQ && (
            <div className="rounded-lg border border-gold/40 bg-gold-muted p-3">
              <div className="text-[12px] uppercase tracking-[0.16em] text-gold mb-1">Review question</div>
              <p className="text-sm text-ink">Would this relationship remain defensible if the shared keyword disappeared?</p>
            </div>
          )}
          {error && <p className="text-sm text-ember" role="alert">{error}</p>}
        </div>
        <DialogFooter>
          <DialogClose asChild><button className="h-10 px-4 rounded-lg border border-hairline text-sm text-ink-muted hover:text-ink">Cancel</button></DialogClose>
          <button onClick={save} className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold">Save</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}