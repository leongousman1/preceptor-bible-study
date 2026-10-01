import React, { useState } from 'react';
import { Link2 } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useAllPrecepts } from '@/lib/useCurated';
import { parseReference, verseRef } from '@/lib/bible';
import { useToast } from '@/components/ui/use-toast';
import SubjectSelector from '@/components/inspector/SubjectSelector';
import { RESOURCES } from '@/lib/planPolicy';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-base md:text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';
const AREA = `${FIELD} py-2`;
const LABEL = 'text-[12px] uppercase tracking-[0.16em] text-ink-muted';

const ROLE_OPTIONS = ['Supports / Parallel', 'Defines / Clarifies', 'Contrasts / Remedy', 'Cause / Effect', 'Quotation / Fulfillment', 'Identity / Role', 'Parallel Narrative', 'Other'];
const RETRIEVAL_OPTIONS = [
  { value: 'MEMORY', label: 'My memory' },
  { value: 'EXISTING_PRECEPT', label: 'Existing precept / backlink' },
  { value: 'SEARCH', label: 'Search' },
  { value: 'CROSS_REFERENCE', label: 'Cross-reference' },
  { value: 'SUBJECT_OR_CHAIN', label: 'Subject / chain' },
  { value: 'OTHER', label: 'Other' },
];

export default function AddPreceptForm({ sourceRef }) {
  const { actions } = useStudy();
  const all = useAllPrecepts();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [evidentiaryRole, setEvidentiaryRole] = useState('');
  const [contribution, setContribution] = useState('');
  const [retrievalOrigin, setRetrievalOrigin] = useState('');
  const [trigger, setTrigger] = useState('');
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [personalSubjectId, setPersonalSubjectId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => { setTarget(''); setEvidentiaryRole(''); setContribution(''); setRetrievalOrigin(''); setTrigger(''); setTitle(''); setSubjectId(''); setPersonalSubjectId(''); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const t = parseReference(target);
    if (!t || !t.verse) return setError('Enter a valid verse reference, e.g. Isaiah 44:6');
    const targetRef = verseRef(t.book, t.chapter, t.verse);
    if (targetRef === sourceRef) return setError('A connection must point to a different verse.');
    if (all.some((p) => p.source_ref === sourceRef && p.target_ref === targetRef)) return setError('This connection already exists.');
    if (!evidentiaryRole) return setError('Choose a relationship / evidentiary role.');
    if (!contribution.trim()) return setError('Describe what the target contributes.');
    if (!retrievalOrigin) return setError('Choose how you found this target.');
    const cap = actions.checkCreate(RESOURCES.PERSONAL_PRECEPT);
    if (!cap.allowed) return;
    setSubmitting(true);
    try {
      const rec = await actions.addPrecept({
        source_ref: sourceRef, target_ref: targetRef,
        evidentiary_role: evidentiaryRole,
        target_contribution: contribution.trim(),
        retrieval_origin: retrievalOrigin,
        trigger: trigger.trim() || null,
        title: title.trim() || null,
        subject_id: subjectId || null, personal_subject_id: personalSubjectId || null,
      });
      if (!rec) return;
      toast({ title: 'Candidate connection saved', description: `${sourceRef} → ${targetRef}` });
      setOpen(false); reset();
    } catch (err) {
      console.error('Candidate save failed:', err);
      setError('Could not save this connection. Please try again.');
      toast({ title: 'Connection not saved', description: 'Your input is preserved — please try again.', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full h-11 rounded-lg border border-dashed border-hairline text-sm text-ink-muted hover:text-gold hover:border-gold flex items-center justify-center gap-2">
        <Link2 className="w-4 h-4" /> Connect Scripture
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-lg border border-hairline bg-canvas p-4 space-y-3">
      <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Candidate connection from <span className="text-gold">{sourceRef}</span></div>
      <div>
        <label className={LABEL}>Target Scripture</label>
        <input value={target} onChange={(e) => { setTarget(e.target.value); setError(''); }} placeholder="e.g. Isaiah 44:6" aria-label="Target Scripture" className={`${FIELD} h-11 mt-1`} autoFocus />
      </div>
      <div>
        <label className={LABEL}>Relationship / evidentiary role</label>
        <select value={evidentiaryRole} onChange={(e) => { setEvidentiaryRole(e.target.value); setError(''); }} className={`${FIELD} h-11 mt-1`} aria-label="Relationship / evidentiary role">
          <option value="">— select —</option>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div>
        <label className={LABEL}>Target contribution</label>
        <textarea value={contribution} onChange={(e) => { setContribution(e.target.value); setError(''); }} rows={3} placeholder="What does the target passage add to the source passage or active claim?" aria-label="Target contribution" className={`${AREA} mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Retrieval origin</label>
        <select value={retrievalOrigin} onChange={(e) => { setRetrievalOrigin(e.target.value); setError(''); }} className={`${FIELD} h-11 mt-1`} aria-label="Retrieval origin">
          <option value="">— select —</option>
          {RETRIEVAL_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>
      <div>
        <label className={LABEL}>Trigger (optional)</label>
        <input value={trigger} onChange={(e) => setTrigger(e.target.value)} placeholder="What made you connect these? e.g. shared phrase, same idea, quotation" aria-label="Trigger" className={`${FIELD} h-11 mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Short title (optional)</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A short label for this connection" aria-label="Short title" className={`${FIELD} h-11 mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Subject (optional)</label>
        <SubjectSelector personalSubjectId={personalSubjectId} subjectId={subjectId}
          onChange={({ personalSubjectId: ps, subjectId: cs }) => { setPersonalSubjectId(ps); setSubjectId(cs); }} />
      </div>
      {error && <p className="text-sm text-ember" role="alert">{error}</p>}
      <p className="text-xs text-ink-muted">Saved as a candidate — validate it later once the deeper review fields are filled.</p>
      <div className="flex gap-2">
        <button type="submit" disabled={submitting} className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none">{submitting ? 'Saving…' : 'Save candidate'}</button>
        <button type="button" onClick={() => { setOpen(false); reset(); }} disabled={submitting} className="h-10 px-4 rounded-lg border border-hairline text-sm text-ink-muted hover:text-ink disabled:opacity-40 disabled:pointer-events-none">Cancel</button>
      </div>
    </form>
  );
}