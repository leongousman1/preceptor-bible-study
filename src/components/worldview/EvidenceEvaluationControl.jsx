import React, { useState, useEffect } from 'react';
import { useMyEvaluation } from '@/lib/useWorldview';

const EVALS = [
  { value: 'ACCEPTED_BY_USER', label: 'Accept', cls: 'bg-gold text-canvas border border-gold' },
  { value: 'REJECTED_BY_USER', label: 'Reject', cls: 'bg-ember text-canvas border border-ember' },
  { value: 'UNCERTAIN_BY_USER', label: 'Uncertain', cls: 'bg-surface-hover text-ink border border-hairline' },
];
const STATES = ['CANDIDATE', 'EXAMINED', 'UNRESOLVED'];
const stateLabel = (s) => s.charAt(0) + s.slice(1).toLowerCase();

export default function EvidenceEvaluationControl({ evidenceId }) {
  const { rec, loading, saving, save } = useMyEvaluation(evidenceId);
  const [note, setNote] = useState('');

  useEffect(() => { setNote(rec?.note || ''); }, [rec?.id]);

  const evalVal = rec?.user_evaluation || null;
  const stateVal = rec?.investigation_state || 'CANDIDATE';

  const setEval = (v) => save({ user_evaluation: v, investigation_state: stateVal, note: note.trim() || null });
  const setState = (v) => save({ user_evaluation: rec?.user_evaluation || 'UNCERTAIN_BY_USER', investigation_state: v, note: note.trim() || null });
  const saveNote = () => save({ user_evaluation: rec?.user_evaluation || 'UNCERTAIN_BY_USER', investigation_state: stateVal, note: note.trim() || null });

  if (loading) return <div className="text-xs text-ink-muted">Loading your evaluation…</div>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {EVALS.map((e) => (
          <button key={e.value} disabled={saving} onClick={() => setEval(e.value)}
            className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center ${evalVal === e.value ? e.cls : 'border border-hairline text-ink-muted'} disabled:opacity-40`}>
            {e.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-[11px] uppercase tracking-wider text-ink-muted">Investigation</label>
        <select value={stateVal} disabled={saving} onChange={(e) => setState(e.target.value)}
          className="h-9 px-2 rounded-lg bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-gold" aria-label="Investigation state">
          {STATES.map((s) => <option key={s} value={s}>{stateLabel(s)}</option>)}
        </select>
      </div>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Your note (optional)" aria-label="Evaluation note"
        className="w-full rounded-lg bg-canvas border border-hairline px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold" />
      <div className="flex items-center gap-2">
        <button onClick={saveNote} disabled={saving} className="h-9 px-3 rounded-lg bg-gold text-canvas text-xs font-semibold disabled:opacity-40">
          {saving ? 'Saving…' : 'Save note'}
        </button>
        {rec && <span className="text-[11px] text-ink-muted">Saved to your account</span>}
      </div>
    </div>
  );
}