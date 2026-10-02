import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, RotateCw, Eye, EyeOff } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useReadingPlan } from '@/lib/useReadingPlan';
import { useChapter } from '@/lib/useChapter';
import { useAllPrecepts } from '@/lib/useCurated';
import { useIsMobile } from '@/hooks/use-mobile';
import { verseRef, startVerseRef } from '@/lib/bible';
import { track } from '@/lib/telemetry';
import ChapterHeader from '@/components/reader/ChapterHeader';
import VerseLine from '@/components/reader/VerseLine';
import { useFreeBibleAudio } from '@/lib/useFreeBibleAudio';
import { setAudioSession, clearAudioSession } from '@/lib/audioSessionStore';
import AudioBar from '@/components/reader/AudioBar';

export default function ScriptureCanvas() {
  const { state, actions, setInsightsOpen } = useStudy();
  const { plan, savePosition, markComplete, parseChapterRef } = useReadingPlan();
  const isMobile = useIsMobile();
  const { book, chapter, verse } = state.reading;
  const { data, isLoading, isError, refetch } = useChapter(book, chapter);
  const precepts = useAllPrecepts();
  const [markupVisible, setMarkupVisible] = useState(true);

  const linked = useMemo(() => {
    const set = new Set();
    precepts.forEach((p) => [p.source, p.target].forEach((r) => {
      if (r && r.book === book && r.chapter === chapter) for (let v = r.verse; v <= (r.verseEnd || r.verse); v++) set.add(v);
    }));
    return set;
  }, [precepts, book, chapter]);

  const marginPrecepts = useMemo(() => {
    const byVerse = new Map();
    const add = (verseNumber, item) => {
      if (!byVerse.has(verseNumber)) byVerse.set(verseNumber, []);
      byVerse.get(verseNumber).push(item);
    };
    precepts.forEach((p) => {
      if (p.source && p.source.book === book && p.source.chapter === chapter) {
        for (let v = p.source.verse; v <= (p.source.verseEnd || p.source.verse); v++) {
          add(v, {
            key: `${p.id || p.source_ref + '|' + p.target_ref}:out:${v}`,
            direction: 'out',
            label: `→ ${p.target_ref}`,
            fromRef: verseRef(book, chapter, v),
            toRef: startVerseRef(p.target_ref),
            subjectId: p.subject_id || null,
            chainId: p.chain_id || null,
          });
        }
      }
      if (p.target && p.target.book === book && p.target.chapter === chapter) {
        for (let v = p.target.verse; v <= (p.target.verseEnd || p.target.verse); v++) {
          add(v, {
            key: `${p.id || p.source_ref + '|' + p.target_ref}:in:${v}`,
            direction: 'in',
            label: `← ${p.source_ref}`,
            fromRef: verseRef(book, chapter, v),
            toRef: startVerseRef(p.source_ref),
            subjectId: p.subject_id || null,
            chainId: p.chain_id || null,
          });
        }
      }
    });
    return byVerse;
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

  // --- Bible Reader audio ---
  // General Reader playback can start anywhere without mutating Daily Reading.
  // When the Reader was explicitly opened from Daily Reading, progress continues
  // to use the existing ReadingPlan. Audio remains Study-Trail-safe.
  const verses = useMemo(() => (data?.verses || []).map((v) => ({ n: v.verse, text: v.text })), [data]);
  const chapterRef = `${book} ${chapter}`;
  const isDailySession = state.readingMode === 'daily';
  const isDailyChapter = !!plan && isDailySession && (
    (plan.today_assigned || []).includes(chapterRef) ||
    (plan.current_book === book && plan.current_chapter === chapter)
  );
  const startVerse = state.reading.verse || (
    plan && isDailySession && plan.current_book === book && plan.current_chapter === chapter
      ? (plan.current_verse || 1)
      : 1
  );

  const autoPlayRef = useRef(null);
  const [followingAudio, setFollowingAudio] = useState(true);
  const audioScrollRef = useRef(null);

  const centerVerse = useCallback((n) => {
    const el = document.getElementById(`v-${n}`);
    const scroller = el?.closest('[data-scroll]');
    if (scroller && el) {
      audioScrollRef.current = scroller;
      scroller.scrollTo({ top: el.offsetTop - scroller.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' });
    }
  }, []);

  const onVerseStart = useCallback((n) => {
    if (plan && isDailyChapter) savePosition(book, chapter, n);
    if (followingAudio) centerVerse(n);
  }, [plan, isDailyChapter, book, chapter, savePosition, followingAudio, centerVerse]);
  const onChapterEnd = useCallback(() => {
    if (!plan || !isDailySession) return;
    const ref = `${book} ${chapter}`;
    const assigned = plan.today_assigned || [];
    const completed = plan.today_completed || [];
    if (!assigned.includes(ref)) return;
    markComplete(ref);
    const next = assigned.find((a) => a !== ref && !completed.includes(a));
    if (next) {
      const r = parseChapterRef(next);
      if (r) {
        autoPlayRef.current = { book: r.book, chapter: r.chapter };
        actions.goToChapter(r.book, r.chapter, 1, { mode: 'daily' });
      }
    }
  }, [plan, isDailySession, book, chapter, markComplete, parseChapterRef, actions]);

  const speech = useFreeBibleAudio({ book, chapter, verses, chapterRef, onVerseStart, onChapterEnd });


  useEffect(() => {
    if (speech.state !== 'playing') return undefined;
    const scroller = audioScrollRef.current || document.querySelector('[data-scroll]');
    if (!scroller) return undefined;
    const stopFollowing = () => setFollowingAudio(false);
    scroller.addEventListener('touchstart', stopFollowing, { passive: true });
    scroller.addEventListener('wheel', stopFollowing, { passive: true });
    return () => {
      scroller.removeEventListener('touchstart', stopFollowing);
      scroller.removeEventListener('wheel', stopFollowing);
    };
  }, [speech.state]);

  const returnToAudio = useCallback(() => {
    setFollowingAudio(true);
    if (speech.currentVerse) centerVerse(speech.currentVerse);
  }, [speech.currentVerse, centerVerse]);


  useEffect(() => {
    const active = speech.state === 'playing' || speech.state === 'paused';
    if (!active) {
      clearAudioSession();
      return undefined;
    }
    setAudioSession({
      active: true,
      state: speech.state,
      chapterRef,
      currentVerse: speech.currentVerse,
      rate: speech.rate,
      mode: speech.mode,
      mediaSessionSupported: speech.mediaSessionSupported,
      onPause: speech.pause,
      onResume: speech.resume,
      onStop: speech.stop,
    });
    return () => clearAudioSession();
  }, [speech.state, speech.currentVerse, speech.rate, speech.mode, speech.mediaSessionSupported, speech.pause, speech.resume, speech.stop, chapterRef]);

  // Stop audio on a manual chapter change (skip during auto-continue).
  useEffect(() => {
    if (autoPlayRef.current) return;
    if (speech.state === 'playing' || speech.state === 'paused') speech.stop();
  }, [book, chapter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Daily Reading Resume requests immediate playback after navigation.
  useEffect(() => {
    if (!data || state.readingMode !== 'daily') return;
    let requested = null;
    try {
      const raw = sessionStorage.getItem('bp:autoPlayDaily');
      requested = raw ? JSON.parse(raw) : null;
    } catch {}
    if (!requested) return;
    const fresh = Date.now() - Number(requested.at || 0) < 15000;
    const matches = requested.book === book && Number(requested.chapter) === Number(chapter);
    if (!fresh || !matches) {
      try { sessionStorage.removeItem('bp:autoPlayDaily'); } catch {}
      return;
    }
    try { sessionStorage.removeItem('bp:autoPlayDaily'); } catch {}
    setFollowingAudio(true);
    speech.play(Number(requested.verse) || 1);
  }, [data, book, chapter, state.readingMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-continue: begin verse 1 when the next assigned chapter finishes loading.
  useEffect(() => {
    if (!data || !autoPlayRef.current) return;
    if (autoPlayRef.current.book === book && autoPlayRef.current.chapter === chapter) {
      autoPlayRef.current = null;
      speech.play(1);
    }
  }, [data, book, chapter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <article className="px-4 md:px-12 pb-[calc(11rem+env(safe-area-inset-bottom))] md:pb-24 max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0"><ChapterHeader verseCount={data?.verses?.length || 1} /></div>
        <button
          type="button"
          onClick={() => setMarkupVisible((v) => !v)}
          aria-pressed={!markupVisible}
          aria-label={markupVisible ? 'Switch to clean reading mode' : 'Show Scripture markup'}
          className="mt-8 md:mt-12 h-10 px-3 shrink-0 rounded-lg border border-hairline text-xs font-semibold text-ink-muted hover:text-gold hover:border-gold inline-flex items-center gap-1.5"
        >
          {markupVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {markupVisible ? 'Clean' : 'Markup'}
        </button>
      </div>
      {(
        <AudioBar
          supported={speech.supported}
          keepAwakeSupported={speech.keepAwakeSupported}
          state={speech.state}
          currentVerse={speech.currentVerse}
          chapterRef={chapterRef}
          rate={speech.rate}
          mode={speech.mode}
          following={followingAudio}
          onFollow={returnToAudio}
          onPlay={() => { setFollowingAudio(true); speech.play(startVerse); }}
          onPause={speech.pause}
          onResume={speech.resume}
          onStop={speech.stop}
          onRate={speech.setRate}
        />
      )}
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
                markupVisible={markupVisible}
                preceptRefs={markupVisible ? (marginPrecepts.get(v.verse) || []) : []}
                onFollowPreceptRef={(item) => actions.followPrecept(item.fromRef, item.toRef, { subjectId: item.subjectId, chainId: item.chainId })}
                hasNote={!!state.notes[ref]} bookmarked={!!state.bookmarks[ref]}
                highlight={markupVisible ? (state.highlights[ref] || null) : null} underline={markupVisible ? (state.underlines[ref] || null) : null}
                functionalIcon={markupVisible ? (state.icons[ref] || null) : null}
                onPhraseHighlight={(span, color) => actions.markPhraseHighlight(ref, color, span)}
                onRemoveHighlight={() => actions.removeHighlight(ref)}
                onUnderline={(span) => actions.setTriggerUnderline(ref, span)}
                onRemoveUnderline={() => actions.removeTriggerUnderline(ref)}
                onSetFunctionalIcon={(iconType) => actions.setFunctionalIcon(ref, iconType)}
                onMoveFunctionalIcon={(xNorm, yNorm) => actions.moveFunctionalIcon(ref, xNorm, yNorm)}
                onRemoveFunctionalIcon={() => actions.removeFunctionalIcon(ref)}
                onListenFromHere={() => {
                  actions.selectVerse(v.verse);
                  setFollowingAudio(true);
                  speech.play(v.verse);
                }}
                onClick={() => {
                  actions.selectVerse(v.verse);
                  if (isMobile) setInsightsOpen(true);
                  if (plan) {
                    const chapterRef = `${book} ${chapter}`;
                    const isToday = (plan.today_assigned || []).includes(chapterRef);
                    const isCurrent = plan.current_book === book && plan.current_chapter === chapter;
                    if (state.readingMode === 'daily' && (isToday || isCurrent)) savePosition(book, chapter, v.verse);
                  }
                }} />
            );
          })}
        </div>
      )}
    </article>
  );
}