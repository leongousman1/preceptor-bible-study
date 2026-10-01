import React, { useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';

// One saved-trail row with inline rename. Preserves id/path/context on rename.
export default function SavedTrailRow({ st, onOpen, onRename, onDelete, topicTitle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(st.title);

  const start = () => { setDraft(st.title); setEditing(true); };
  const cancel = () => { setDraft(st.title); setEditing(false); };
  const save = () => {
    const t = draft.trim();
    if (!t) return;
    onRename(st.id, t);
    setEditing(false);
  };

  return (
    <div className="flex items-center gap-3 px-2 py-2.5">
      <div className="flex-1 min-w-0">
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel(); }}
            aria-label="Rename saved trail"
            className="h-9 w-full px-2 rounded-lg bg-surface border border-gold/50 text-sm text-ink focus:outline-none"
          />
        ) : (
          <>
            <div className="font-display text-gold truncate">{st.title}</div>
            <div className="text-xs text-ink-muted truncate">From {st.origin} · {st.steps.length} steps</div>
            {topicTitle && <div className="text-[11px] text-gold/80 truncate">Big Question · {topicTitle}</div>}
          </>
        )}
      </div>
      {editing ? (
        <div className="flex gap-1">
          <button onClick={save} disabled={!draft.trim()} aria-label="Save rename" className="w-9 h-9 rounded-lg flex items-center justify-center text-gold hover:bg-surface-hover disabled:opacity-40"><Check className="w-4 h-4" /></button>
          <button onClick={cancel} aria-label="Cancel rename" className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:bg-surface-hover"><X className="w-4 h-4" /></button>
        </div>
      ) : (
        <div className="flex gap-1">
          <button onClick={start} aria-label="Rename saved trail" className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-gold hover:bg-surface-hover"><Pencil className="w-4 h-4" /></button>
          <button onClick={() => onOpen(st)} className="h-9 px-3 rounded-lg border border-hairline text-sm hover:bg-surface-hover">Open</button>
          <button onClick={() => onDelete(st.id)} aria-label="Delete saved trail" className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ember hover:bg-surface-hover"><Trash2 className="w-4 h-4" /></button>
        </div>
      )}
    </div>
  );
}