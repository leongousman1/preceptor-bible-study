import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { BOOKS, neighborChapter } from '@/lib/bible';
import S12Chip from '@/components/reader/S12Chip';

export default function ChapterHeader({ verseCount = 1 }) {
  const { state, actions } = useStudy();
  const { book, chapter, verse } = state.reading;
  const currentBook = BOOKS.find((b) => b.name === book);
  const prev = neighborChapter(book, chapter, -1);
  const next = neighborChapter(book, chapter, 1);
  const btn = 'w-11 h-11 rounded-lg border border-hairline flex items-center justify-center text-ink-muted hover:text-gold hover:border-gold disabled:opacity-30 disabled:pointer-events-none';

  return (
    <header className="pt-8 md:pt-12 pb-6 border-b border-hairline mb-6">
      <div className="text-[12px] uppercase tracking-[0.2em] text-ink-muted">King James Version</div>
      <div className="flex items-end justify-between gap-4 mt-2">
        <h1 className="font-display text-[32px] leading-tight text-ink [text-shadow:0_0_40px_rgba(212,163,89,0.25)]">
          {book} <span className="text-gold">{chapter}</span>{verse ? <span className="text-ink-muted text-xl">:{verse}</span> : null}
        </h1>
        <div className="flex gap-2">
          <button className={btn} disabled={!prev} onClick={() => actions.goToChapter(prev.book, prev.chapter, 1, { mode: 'general' })} aria-label="Previous chapter"><ChevronLeft className="w-5 h-5" /></button>
          <button className={btn} disabled={!next} onClick={() => actions.goToChapter(next.book, next.chapter, 1, { mode: 'general' })} aria-label="Next chapter"><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-4" aria-label="Bible passage selector">
        <label className="min-w-0">
          <span className="sr-only">Book</span>
          <select
            value={book}
            onChange={(e) => actions.goToChapter(e.target.value, 1, 1, { mode: 'general' })}
            className="w-full h-10 rounded-lg border border-hairline bg-canvas px-2 text-sm text-ink"
          >
            {BOOKS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Chapter</span>
          <select
            value={chapter}
            onChange={(e) => actions.goToChapter(book, Number(e.target.value), 1, { mode: 'general' })}
            className="w-full h-10 rounded-lg border border-hairline bg-canvas px-2 text-sm text-ink"
          >
            {Array.from({ length: Number(currentBook?.chapters) || 1 }, (_, i) => i + 1).map((c) => <option key={c} value={c}>Chapter {c}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Verse</span>
          <select
            value={verse || 1}
            onChange={(e) => actions.goToChapter(book, chapter, Number(e.target.value), { mode: 'general' })}
            className="w-full h-10 rounded-lg border border-hairline bg-canvas px-2 text-sm text-ink"
          >
            {Array.from({ length: Math.max(verseCount, 1) }, (_, i) => i + 1).map((v) => <option key={v} value={v}>Verse {v}</option>)}
          </select>
        </label>
      </div>
      <S12Chip />
    </header>
  );
}