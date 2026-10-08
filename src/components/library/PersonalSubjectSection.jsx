import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { Card, SectionLabel } from '@/components/ui/study';
import PersonalSubjectCard from '@/components/library/PersonalSubjectCard';
import { RESOURCES } from '@/lib/planPolicy';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';

// Compact "My Subjects" section for the Library: create + list user-owned
// PersonalSubjects. Active subjects first; archived still shown (resolvable,
// excluded from assignment selectors). Curated Subjects remain untouched below.
export default function PersonalSubjectSection({ openId, onToggle }) {
  const { personalSubjects, checkCreate } = useStudy();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [anchor, setAnchor] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const { createPersonalSubject } = useStudy();

  const sorted = [...(personalSubjects || [])].sort((a, b) => Number(a.status === 'archived') - Number(b.status === 'archived') || b.updated - a.updated);

  const submit = async () => {
    if (!title.trim() || busy) return;
    const cap = checkCreate(RESOURCES.PERSONAL_SUBJECT);
    if (!cap.allowed) return;
    setBusy(true);
    const rec = await createPersonalSubject({ title, anchor_ref: anchor, description: desc });
    setBusy(false);
    if (rec) {
      setTitle(''); setAnchor(''); setDesc(''); setCreating(false);
      onToggle(rec.id);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <SectionLabel>My Subjects</SectionLabel>
        {!creating && (
          <button onClick={() => setCreating(true)} className="h-9 px-3 rounded-lg border border-hairline text-sm text-ink-muted hover:text-gold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> New personal subject
          </button>
        )}
      </div>

      {creating && (
        <Card className="p-4 space-y-2 border-gold/40">
          <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="Title, e.g. Righteousness" aria-label="Personal subject title" className={`${FIELD} h-10`} />
          <input value={anchor} onChange={(e) => setAnchor(e.target.value)} placeholder="Anchor reference (optional), e.g. Psalm 119:172" aria-label="Anchor reference" className={`${FIELD} h-10`} />
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short description (optional)" aria-label="Description" className={`${FIELD} h-10`} />
          <div className="flex gap-2">
            <button onClick={submit} disabled={!title.trim() || busy} className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none">{busy ? 'Saving…' : 'Create subject'}</button>
            <button onClick={() => setCreating(false)} className="h-10 px-4 rounded-lg border border-hairline text-sm text-ink-muted">Cancel</button>
          </div>
        </Card>
      )}

      {sorted.length === 0 && !creating && (
        <p className="text-sm text-ink-muted">No personal subjects yet. Create one to organize your own study of a theme.</p>
      )}

      {sorted.map((s) => (
        <PersonalSubjectCard key={s.id} subject={s} open={openId === s.id} onToggle={() => onToggle(openId === s.id ? null : s.id)} />
      ))}
    </div>
  );
}