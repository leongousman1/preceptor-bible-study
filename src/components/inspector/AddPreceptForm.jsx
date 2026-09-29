import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated, useAllPrecepts } from '@/lib/useCurated';
import { parseReference, verseRef } from '@/lib/bible';
import { useToast } from '@/components/ui/use-toast';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-base md:text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';

export default function AddPreceptForm({ sourceRef }) {
  const { actions } = useStudy();
  const { subjects } = useCurated();
  const all = useAllPrecepts();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [explanation, setExplanation] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const t = parseReference(target);
    if (!t || !t.verse) return setError('Enter a valid verse reference, e.g. Isaiah 44:6');
    const targetRef = verseRef(t.book, t.chapter, t.verse);
    if (targetRef === sourceRef) return setError('A precept must point to a different verse.');
    if (all.some((p) => p.source_ref === sourceRef && p.target_ref === targetRef)) return setError('This precept already exists.');
    actions.addPrecept({ source_ref: sourceRef, target_ref: targetRef, explanation: explanation.trim(), subject_id: subjectId || null });
    toast({ title: 'Precept saved', description: `${sourceRef} → ${targetRef}` });
    setOpen(false); setTarget(''); setExplanation(''); setSubjectId(''); setError('');
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full h-11 rounded-lg border border-dashed border-hairline text-sm text-ink-muted hover:text-gold hover:border-gold flex items-center justify-center gap-2">
        <Plus className="w-4 h-4" /> Add personal precept
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-lg border border-hairline bg-canvas p-4 space-y-3">
      <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">New precept from <span className="text-gold">{sourceRef}</span></div>
      <input value={target} onChange={(e) => { setTarget(e.target.value); setError(''); }} placeholder="Supporting verse, e.g. Isaiah 44:6" aria-label="Supporting verse" className={`${FIELD} h-11`} autoFocus />
      <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Why these connect (optional)" rows={3} aria-label="Explanation" className={`${FIELD} py-2`} />
      <div>
        <label className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Subject (optional)</label>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={`${FIELD} h-11 mt-1`} aria-label="Subject (optional)">
          <option value="">No subject</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <p className="text-[12px] text-ink-muted mt-1">A Scripture connection does not need a Subject to be saved.</p>
      </div>
      {error && <p className="text-sm text-ember" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold">Save precept</button>
        <button type="button" onClick={() => setOpen(false)} className="h-10 px-4 rounded-lg border border-hairline text-sm text-ink-muted hover:text-ink">Cancel</button>
      </div>
    </form>
  );
}