import React from 'react';
import { Bookmark } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useChapter } from '@/lib/useChapter';

export default function SelectedVerseHeader({ selRef }) {
  const { state, actions } = useStudy();
  const { data } = useChapter(state.reading.book, state.reading.chapter);
  const text = data?.verses.find((v) => v.verse === state.selected)?.text;
  const saved = selRef && !!state.bookmarks[selRef];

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
        </>
      ) : (
        <h2 className="font-display text-[28px] leading-tight text-ink mt-1">Select a verse</h2>
      )}
    </div>
  );
}