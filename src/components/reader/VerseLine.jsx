import React from 'react';
import { Bookmark, Link2, NotebookPen } from 'lucide-react';

// Highlight colors are semantic topic marks, not brand tokens.
// Literal class maps so Tailwind JIT generates each variant.
const HIGHLIGHT_LABEL = {
  green: 'Keys',
  blue: 'Law',
  yellow: 'Elect / Chosen',
  pink: 'New Covenant',
  purple: 'Prophecy',
  orange: 'Promise',
  red: 'Judgment',
};
const BAR_SHADOW = {
  green: 'shadow-[inset_3px_0_0_#10B981]',
  blue: 'shadow-[inset_3px_0_0_#0EA5E9]',
  yellow: 'shadow-[inset_3px_0_0_#EAB308]',
  pink: 'shadow-[inset_3px_0_0_#EC4899]',
  purple: 'shadow-[inset_3px_0_0_#C084FC]',
  orange: 'shadow-[inset_3px_0_0_#FB923C]',
  red: 'shadow-[inset_3px_0_0_#F87171]',
};
const TINT_BG = {
  green: 'bg-emerald-400/10',
  blue: 'bg-sky-400/10',
  yellow: 'bg-yellow-400/10',
  pink: 'bg-pink-400/10',
  purple: 'bg-purple-400/10',
  orange: 'bg-orange-400/10',
  red: 'bg-red-400/10',
};
const DOT_BG = {
  green: 'bg-emerald-400',
  blue: 'bg-sky-400',
  yellow: 'bg-yellow-400',
  pink: 'bg-pink-400',
  purple: 'bg-purple-400',
  orange: 'bg-orange-400',
  red: 'bg-red-400',
};

export default function VerseLine({ n, text, selected, hasPrecepts, hasNote, bookmarked, highlighted, fontSize, onClick }) {
  const hl = highlighted || null;
  const base = 'w-full text-left flex gap-3 rounded-lg px-3 py-2 transition-colors scroll-mt-40 ring-inset';
  const stateCls = hl
    ? `${TINT_BG[hl]} ${BAR_SHADOW[hl]} ${selected ? 'ring-1 ring-gold/35' : 'hover:ring-1 hover:ring-hairline/60'}`
    : selected
      ? 'bg-gold-muted shadow-[inset_3px_0_0_#D4A359] ring-1 ring-gold/25'
      : 'hover:bg-surface hover:ring-1 hover:ring-hairline/60';
  return (
    <button
      id={`v-${n}`}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={hl ? `Highlighted ${hl}: ${HIGHLIGHT_LABEL[hl] || hl}` : undefined}
      className={`${base} ${stateCls}`}
    >
      <span className="font-display text-gold text-sm pt-1.5 w-7 shrink-0 text-right tabular-nums">{n}</span>
      <span className="font-body text-ink flex-1" style={{ fontSize, lineHeight: 1.75 }}>{text}</span>
      <span className="flex flex-col gap-1.5 pt-2 shrink-0 w-4">
        {hl && <span aria-hidden className={`w-2 h-2 rounded-full ${DOT_BG[hl]} mt-0.5`} />}
        {hasPrecepts && <><Link2 className="w-4 h-4 text-gold" aria-hidden /><span className="sr-only">Has precepts</span></>}
        {hasNote && <><NotebookPen className="w-4 h-4 text-ink-muted" aria-hidden /><span className="sr-only">Has note</span></>}
        {bookmarked && <><Bookmark className="w-4 h-4 text-ember fill-ember" aria-hidden /><span className="sr-only">Bookmarked</span></>}
      </span>
    </button>
  );
}