import React, { useState } from 'react';
import { BookmarkPlus, Check, X } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';

export default function SaveTrailButton() {
  const { state, actions } = useStudy();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  if (!state.trail) return null;

  const submit = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    await actions.saveTrail(title);
    setSaving(false);
    setTitle('');
    setOpen(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="h-10 px-3 rounded-lg border border-hairline text-sm flex items-center gap-1.5 hover:bg-surface-hover">
        <BookmarkPlus className="w-4 h-4" /> Save trail
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') { setOpen(false); setTitle(''); } }}
        placeholder="Trail title" aria-label="Saved trail title"
        className="h-10 px-3 rounded-lg bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold w-44" />
      <button onClick={submit} disabled={saving || !title.trim()}
        className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none">
        {saving ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />} Save
      </button>
      <button onClick={() => { setOpen(false); setTitle(''); }} aria-label="Cancel save trail" className="h-10 w-10 rounded-lg flex items-center justify-center text-ink-muted hover:bg-surface-hover"><X className="w-4 h-4" /></button>
    </div>
  );
}