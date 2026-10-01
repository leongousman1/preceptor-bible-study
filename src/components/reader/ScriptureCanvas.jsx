import React, { useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useReadingPlan } from '@/lib/useReadingPlan';
import { useChapter } from '@/lib/useChapter';
import { useAllPrecepts } from '@/lib/useCurated';
import { useIsMobile } from '@/hooks/use-mobile';
import { verseRef } from '@/lib/bible';
import { track } from '@/lib/telemetry';
import ChapterHeader from '@/components/reader/ChapterHeader';
import VerseLine from '@/components/reader/VerseLine';

export default function ScriptureCanvas() {
  const { state, actions, setInsightsOpen } = useStudy();
  const { plan, savePosition } = useReadingPlan();
  const isMobile = useIsMobile();
  const { book, chapter, verse } = state.reading;
  const { data, isLoading, isError, refetch } = useChapter(book, chapter);
  const precepts = useAllPrecepts();

  const linked = useMemo(() => {
    const set = new Set();
    precepts.forEach((p) => [p.source, p.target].forEach((r) => {
      if (r && r.book === book && r.chapter === chapter) for (let v = r.verse; v <= (r.verseEnd || r.verse); v++) set.add(v);
    }));
    return set;
  }, [precepts, book, chapter]);

  useEffect(() => {
    const el = data && verse && document.getElementById(`v-${verse}`);
    const scroller = el?.closest('[data-scroll]');
    if (scroller) scroller.scrollTo({ top: el.offsetTop - scroller.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' });
  }, [data, book, chapter, verse, state.trail?.cursor]);

  const firstLoad = useRef(true);
  useEffect(() => {
    if (!data) return;
    if (firstLoad.current) { firstLoad.current = false; return; }
    track('passage_opened', { ref: `${book} ${chapter}` });
  }, [data, book, chapter]);

  return (
    <article className="px-4 md:px-12 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-16 max-w-3xl">
      <ChapterHeader />
      {isLoading && (
        <div className="space-y-4" aria-label="Loading chapter">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-5 rounded bg-surface animate-pulse" style={{ width: `${70 + ((i * 13) % 30)}%` }} />)}
        </div>
      )}
      {isError && (
        <div className="rounded-lg border border-ember/50 bg-surface p-6 text-center">
          <AlertTriangle className="w-6 h-6 text-ember mx-auto mb-2" />
          <p className="text-ink mb-4">This chapter couldn't be loaded. Check your connection and try again.</p>
          <button onClick={() => refetch()} className="h-11 px-4 rounded-lg bg-gold text-canvas font-semibold inline-flex items-center gap-2"><RotateCw className="w-4 h-4" /> Retry</button>
        </div>
      )}
      {data && (
        <div className="space-y-1">
          {data.verses.map((v) => {
            const ref = verseRef(book, chapter, v.verse);
            return (
              <VerseLine key={v.verse} n={v.verse} text={v.text} fontSize={state.settings.fontSize}
                selected={state.selected === v.verse} hasPrecepts={linked.has(v.verse)}
                hasNote={!!state.notes[ref]} bookmarked={!!state.bookmarks[ref]} highlighted={state.highlights[ref]?.color || null}
                onClick={() => {
                  actions.selectVerse(v.verse);
                  if (isMobile) setInsightsOpen(true);
                  // Trail-safe: persist Daily Reading resume position only when the
                  // open chapter belongs to today's assignment or is the plan's
                  // current chapter. Never touches the Study Trail.
                  if (plan) {
                    const ref = `${book} ${chapter}`;
                    const isToday = (plan.today_assigned || []).includes(ref);
                    const isCurrent = plan.current_book === book && plan.current_chapter === chapter;
                    if (isToday || isCurrent) savePosition(book, chapter, v.verse);
                  }
                }} />
            );
          })}
        </div>
      )}
    </article>
  );
}