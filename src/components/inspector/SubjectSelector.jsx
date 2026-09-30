import React, { useState } from 'react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';

// Grouped subject selector for personal-precept forms.
// value is split: personalSubjectId (user-owned PersonalSubject) XOR subject_id (curated).
// On selection, personal clears curated and vice-versa; "No subject" clears both.
// "+ New personal subject" opens an inline create form that, on success,
// immediately selects the new PersonalSubject without leaving the workflow.
export default function SubjectSelector({ personalSubjectId, subjectId, onChange, ariaLabel = 'Subject (optional)' }) {
  const { personalSubjects, createPersonalSubject } = useStudy();
  const { subjects } = useCurated();
  const [creating, setCreating] = useState(false);
  const [t, setT] = useState('');
  const [anchor, setAnchor] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  const active = (personalSubjects || []).filter((s) => s.status !== 'archived');
  // current value encodes the select's single value string: p:<id> | c:<id> | ''
  const curVal = personalSubjectId ? `p:${personalSubjectId}` : (subjectId ? `c:${subjectId}` : '');

  const pick = (val) => {
    if (!val) return onChange({ personalSubjectId: null, subjectId: null });
    if (val.startsWith('p:')) return onChange({ personalSubjectId: val.slice(2), subjectId: null });
    if (val.startsWith('c:')) return onChange({ personalSubjectId: null, subjectId: val.slice(2) });
  };

  const submit = async () => {
    if (!t.trim() || busy) return;
    setBusy(true);
    const rec = await createPersonalSubject({ title: t, anchor_ref: anchor, description: desc });
    setBusy(false);
    if (rec) {
      onChange({ personalSubjectId: rec.id, subjectId: null });
      setCreating(false); setT(''); setAnchor(''); setDesc('');
    }
  };

  if (creating) {
    return (
      <div className="rounded-lg border border-gold/40 bg-canvas p-3 space-y-2">
        <div className="text-[12px] uppercase tracking-[0.16em] text-gold">New personal subject</div>
        <input value={t} onChange={(e) => setT(e.target.value)} autoFocus placeholder="Title, e.g. Righteousness" aria-label="Personal subject title" className={`${FIELD} h-10`} />
        <input value={anchor} onChange={(e) => setAnchor(e.target.value)} placeholder="Anchor reference (optional), e.g. Psalm 119:172" aria-label="Anchor reference" className={`${FIELD} h-10`} />
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short description (optional)" aria-label="Description" className={`${FIELD} h-10`} />
        <div className="flex gap-2">
          <button type="button" onClick={submit} disabled={!t.trim() || busy} className="h-9 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none">{busy ? 'Saving…' : 'Create & select'}</button>
          <button type="button" onClick={() => setCreating(false)} className="h-9 px-3 rounded-lg border border-hairline text-sm text-ink-muted hover:text-ink">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <select value={curVal} onChange={(e) => { const v = e.target.value; if (v === '__new__') setCreating(true); else pick(v); }} className={`${FIELD} h-11 mt-1`} aria-label={ariaLabel}>
        <option value="">No subject</option>
        {active.length > 0 && (
          <optgroup label="My Subjects">
            {active.map((s) => <option key={s.id} value={`p:${s.id}`}>{s.title}</option>)}
          </optgroup>
        )}
        {subjects.length > 0 && (
          <optgroup label="Curated Subjects">
            {subjects.map((s) => <option key={s.id} value={`c:${s.id}`}>{s.title}</option>)}
          </optgroup>
        )}
        <option value="__new__">＋ New personal subject…</option>
      </select>
      <p className="text-[12px] text-ink-muted mt-1">A Scripture connection does not need a Subject to be saved.</p>
    </div>
  );
}