import React, { useState } from 'react';
import { Bookmark, Copy, Check, Highlighter, X } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useChapter } from '@/lib/useChapter';

const COLORS = [
  { key: 'yellow', cls: 'bg-yellow-400', label: 'Yellow' },
  { key: 'green', cls: 'bg-emerald-400', label: 'Green' },
  { key: 'blue', cls: 'bg-sky-400', label: 'Blue' },
  { key: 'pink', cls: 'bg-pink-400', label: 'Pink' },
];
const DOT = { yellow: 'bg-yellow-400', green: 'bg-emerald-400', blue: 'bg-sky-400', pink: 'bg-pink-400' };

export default function SelectedVerseHeader({ selRef }) {
  const { state, actions } = useStudy();
  const { data } = useChapter(state.reading.book, state.reading.chapter);
  const text = data?.verses.find((v) => v.verse === state.selected)?.text;
  const saved = selRef && !!state.bookmarks[selRef];
  const highlight = selRef ? state.highlights[selRef] : null;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const applyColor = (color) => {
    if (!selRef) return;
    if (highlight) actions.recolorHighlight(selRef, color);
    else actions.addHighlight(selRef, color);
    setPaletteOpen(false);
  };
  const removeHl = () => { if (highlight) actions.removeHighlight(selRef); setPaletteOpen(false); };
  const copy = async () => {
    if (!selRef || !text) return;
    try {
      await navigator.clipboard.writeText(`${selRef} — ${text}`);
      setCopied(true); setTimeout(() => setCopied(false), 1500);
    } catch (e) { console.error('Copy failed', e); }
  };

  return (
    <div className="px-4 pt-5 pb-4 border-b border-hairline bg-[radial-gradient(ellipse_at_top_left,rgba(212,163,89,0.10),transparent_60%)]">
      <div className="text-[12px] uppercase tracking-[0.2em] text-ink-muted">Preceptor Insights · {selRef || 'No verse'}</div>
      {selRef ? (
        <>
          <div className="flex items-start justify-between gap-3 mt-1">
            <h2 className="font-display text-[28px] leading-tight text-gold">{selRef}</h2>
            <button onClick={() => actions.toggleBookmark(selRef)} aria-pressed={saved}
              className={`h-10 px-3 rounded-lg border text-sm flex items-center gap-1.5 shrink-0 ${saved ? 'border-ember/60 text-ember bg-ember/10' : 'border-hairline text-ink-muted hover:text-ink'}`}>
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-ember' : ''}`} /> {saved ? 'Saved' : 'Save'}
            </button>
          </div>
          {text && <p className="font-body italic text-ink-muted text-[15px] leading-relaxed mt-2 line-clamp-3">{text}</p>}
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <div className="relative">
              <button onClick={() => setPaletteOpen((o) => !o)} aria-expanded={paletteOpen}
                className={`h-9 px-3 rounded-lg border text-sm flex items-center gap-1.5 ${highlight ? 'border-gold/50 text-gold bg-gold-muted' : 'border-hairline text-ink-muted hover:text-ink'}`}>
                <Highlighter className="w-4 h-4" /> Highlight
                {highlight && <span aria-hidden className={`w-2.5 h-2.5 rounded-full ${DOT[highlight.color]}`} />}
              </button>
              {paletteOpen && (
                <div className="absolute z-20 mt-1 left-0 flex items-center gap-1.5 rounded-lg border border-hairline bg-surface p-1.5 shadow-lg">
                  {COLORS.map((c) => (
                    <button key={c.key} onClick={() => applyColor(c.key)} aria-label={c.label}
                      className={`w-7 h-7 rounded-md ${c.cls} hover:ring-2 hover:ring-gold/50 ${highlight?.color === c.key ? 'ring-2 ring-gold' : ''}`} />
                  ))}
                  {highlight && (
                    <button onClick={removeHl} aria-label="Remove highlight" className="w-7 h-7 rounded-md border border-hairline text-ink-muted hover:text-ember flex items-center justify-center">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
            <button onClick={copy} className="h-9 px-3 rounded-lg border border-hairline text-ink-muted hover:text-ink text-sm flex items-center gap-1.5">
              {copied ? <><Check className="w-4 h-4 text-emerald-400" /> Copied</> : <><Copy className="w-4 h-4" /> Copy</>}
            </button>
          </div>
        </>
      ) : (
        <h2 className="font-display text-[28px] leading-tight text-ink mt-1">Select a verse</h2>
      )}
    </div>
  );
}