import React from 'react';
import { Bookmark, Link2, NotebookPen } from 'lucide-react';

export default function VerseLine({ n, text, selected, hasPrecepts, hasNote, bookmarked, fontSize, onClick }) {
  return (
    <button
      id={`v-${n}`}
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full text-left flex gap-3 rounded-lg px-3 py-2 transition-colors scroll-mt-40 ring-inset ${
        selected ? 'bg-gold-muted shadow-[inset_3px_0_0_#D4A359] ring-1 ring-gold/25' : 'hover:bg-surface hover:ring-1 hover:ring-hairline/60'
      }`}
    >
      <span className="font-display text-gold text-sm pt-1.5 w-7 shrink-0 text-right tabular-nums">{n}</span>
      <span className="font-body text-ink flex-1" style={{ fontSize, lineHeight: 1.75 }}>{text}</span>
      <span className="flex flex-col gap-1.5 pt-2 shrink-0 w-4">
        {hasPrecepts && <><Link2 className="w-4 h-4 text-gold" aria-hidden /><span className="sr-only">Has precepts</span></>}
        {hasNote && <><NotebookPen className="w-4 h-4 text-ink-muted" aria-hidden /><span className="sr-only">Has note</span></>}
        {bookmarked && <><Bookmark className="w-4 h-4 text-ember fill-ember" aria-hidden /><span className="sr-only">Bookmarked</span></>}
      </span>
    </button>
  );
}