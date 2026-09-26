import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { neighborChapter } from '@/lib/bible';
import S12Chip from '@/components/reader/S12Chip';

export default function ChapterHeader() {
  const { state, actions } = useStudy();
  const { book, chapter } = state.reading;
  const prev = neighborChapter(book, chapter, -1);
  const next = neighborChapter(book, chapter, 1);
  const btn = 'w-11 h-11 rounded-lg border border-hairline flex items-center justify-center text-ink-muted hover:text-gold hover:border-gold disabled:opacity-30 disabled:pointer-events-none';

  return (
    <header className="pt-8 md:pt-12 pb-6 border-b border-hairline mb-6">
      <div className="text-[12px] uppercase tracking-[0.2em] text-ink-muted">King James Version</div>
      <div className="flex items-end justify-between gap-4 mt-2">
        <h1 className="font-display text-[32px] leading-tight text-ink [text-shadow:0_0_40px_rgba(212,163,89,0.25)]">
          {book} <span className="text-gold">{chapter}</span>
        </h1>
        <div className="flex gap-2">
          <button className={btn} disabled={!prev} onClick={() => actions.goToChapter(prev.book, prev.chapter)} aria-label="Previous chapter"><ChevronLeft className="w-5 h-5" /></button>
          <button className={btn} disabled={!next} onClick={() => actions.goToChapter(next.book, next.chapter)} aria-label="Next chapter"><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>
      <S12Chip />
    </header>
  );
}