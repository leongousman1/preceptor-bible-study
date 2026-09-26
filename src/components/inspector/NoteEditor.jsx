import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';

export default function NoteEditor({ refStr }) {
  const { state, actions } = useStudy();
  const saved = state.notes[refStr]?.text || '';
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState(saved ? 'saved' : 'idle');
  const pending = useRef(null);

  const commit = (value) => {
    if (value.trim()) actions.saveNote(refStr, value);
    else actions.deleteNote(refStr);
  };

  useEffect(() => {
    if (text === saved) return;
    setStatus('saving');
    pending.current = text;
    const t = setTimeout(() => { commit(text); pending.current = null; setStatus(text.trim() ? 'saved' : 'idle'); }, 600);
    return () => clearTimeout(t);
  }, [text]);

  // Flush an unsaved draft when switching verses or closing the panel.
  useEffect(() => () => { if (pending.current !== null) commit(pending.current); }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Private note</div>
        <div className="text-xs text-ink-muted flex items-center gap-1.5" aria-live="polite">
          {status === 'saving' && <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving</>}
          {status === 'saved' && <><Check className="w-3.5 h-3.5 text-gold" /> Saved</>}
        </div>
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} placeholder={`Write what you see in ${refStr}…`}
        className="w-full rounded-lg bg-canvas border border-hairline p-3 font-body text-base leading-relaxed text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold" />
      <div className="flex items-center justify-between">
        <Link to="/notes" className="text-sm text-gold hover:underline underline-offset-4">All notes & bookmarks</Link>
        {saved && (
          <button onClick={() => { pending.current = null; actions.deleteNote(refStr); setText(''); setStatus('idle'); }}
            className="h-10 px-3 rounded-lg border border-hairline text-sm text-ink-muted hover:text-ember flex items-center gap-1.5">
            <Trash2 className="w-4 h-4" /> Delete note
          </button>
        )}
      </div>
    </div>
  );
}