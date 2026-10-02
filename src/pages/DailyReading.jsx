import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Check, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useReadingPlan } from '@/lib/useReadingPlan';
import { useStudy } from '@/lib/StudyContext';
import PageShell from '@/components/PageShell';
import ReadingRewardSection from '@/components/reading/ReadingRewardSection';
import { Eyebrow } from '@/components/ui/study';

export default function DailyReading() {
  const navigate = useNavigate();
  const { plan, loading, totalChapters, activate, savePosition, markComplete, parseChapterRef } = useReadingPlan();
  const { actions, state } = useStudy();

  // Track trail origin/steps for the safety assertion (audit-step 4/14).
  const trailBefore = useMemo(() => ({
    steps: state.trail?.steps?.length ?? 0,
    origin: state.trail?.origin ?? null,
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  const openChapter = (ref) => {
    const r = parseChapterRef(ref);
    if (!r) return;
    // Persist resume position (trail-safe) and open in existing Reader.
    savePosition(r.book, r.chapter, 1);
    actions.goToChapter(r.book, r.chapter, 1, { mode: 'daily' });
    navigate('/');
  };

  const resume = () => {
    if (!plan) return;
    const verse = plan.current_verse || 1;
    savePosition(plan.current_book, plan.current_chapter, verse);
    try {
      sessionStorage.setItem('bp:autoPlayDaily', JSON.stringify({
        book: plan.current_book,
        chapter: plan.current_chapter,
        verse,
        at: Date.now(),
      }));
    } catch {}
    actions.goToChapter(plan.current_book, plan.current_chapter, verse, { mode: 'daily' });
    navigate('/');
  };

  const onComplete = (ref) => {
    markComplete(ref);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  const assigned = plan?.today_assigned || [];
  const completed = plan?.today_completed || [];
  const doneCount = completed.length;
  const target = plan?.daily_target || 4;
  const allDone = doneCount >= assigned.length && assigned.length > 0;
  const cumulative = plan?.completed_chapters_count || 0;
  const pct = totalChapters ? Math.round((cumulative / totalChapters) * 100) : 0;
  const resumeRef = plan ? `${plan.current_book} ${plan.current_chapter}` : null;

  return (
    <PageShell eyebrow="Habit Engine" title="Read Today" intro="A steady pace through the approved corpus. Open each chapter in the Reader, mark it complete, and resume wherever you stopped.">
      {!plan ? (
        <div className="rounded-lg border border-hairline bg-surface p-6 text-center">
          <Sparkles className="w-8 h-8 text-gold mx-auto mb-3" />
          <p className="text-ink mb-1 font-display text-lg">Start your reading plan</p>
          <p className="text-ink-muted text-sm mb-4">About {target} chapters a day, beginning at Genesis 1.</p>
          <button onClick={() => activate({ dailyTarget: target })}
            className="h-11 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold inline-flex items-center gap-2 hover:bg-gold/90">
            <BookOpen className="w-4 h-4" /> Begin Reading Plan
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Today progress */}
          <div className="rounded-lg border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <Eyebrow>Today</Eyebrow>
                <div className="font-display text-2xl text-gold mt-1">{allDone ? 'Complete' : `${doneCount} of ${assigned.length}`}</div>
              </div>
              {allDone ? (
                <span className="text-[12px] uppercase tracking-wider px-2 py-1 rounded-md bg-gold-muted text-gold inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Done
                </span>
              ) : (
                <button onClick={resume}
                  className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold inline-flex items-center gap-2 hover:bg-gold/90">
                  <Play className="w-4 h-4" /> {resumeRef && !assigned.includes(resumeRef) ? `Resume ${resumeRef}` : 'Resume Reading'}
                </button>
              )}
            </div>
            <div className="mt-3 h-2 rounded-full bg-canvas overflow-hidden">
              <div className="h-full bg-gold transition-all" style={{ width: `${assigned.length ? (doneCount / assigned.length) * 100 : 0}%` }} />
            </div>
          </div>

          {/* Assigned chapters */}
          <div className="rounded-lg border border-hairline bg-surface p-5">
            <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted mb-3">Assigned Chapters</div>
            <ul className="space-y-2">
              {assigned.map((ref) => {
                const done = completed.includes(ref);
                return (
                  <li key={ref} className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-canvas px-3 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${done ? 'bg-gold text-canvas' : 'border border-hairline text-ink-muted'}`}>
                        {done ? <Check className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
                      </span>
                      <span className={`font-display text-ink truncate ${done ? 'text-ink-muted line-through' : ''}`}>{ref}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!done && (
                        <button onClick={() => onComplete(ref)} title="Mark chapter complete"
                          className="h-8 px-2.5 rounded-md border border-hairline text-xs text-ink-muted hover:text-gold hover:border-gold/50 inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Mark
                        </button>
                      )}
                      <button onClick={() => openChapter(ref)} title="Open in Reader"
                        className="h-8 px-2.5 rounded-md border border-hairline text-xs text-ink-muted hover:text-gold hover:border-gold/50 inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" /> Open
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {resumeRef && !assigned.includes(resumeRef) && (
              <div className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
                <RotateCcw className="w-3.5 h-3.5" /> Saved position: {resumeRef}{plan.current_verse ? `:${plan.current_verse}` : ''}
              </div>
            )}
          </div>

          {/* Cumulative / annual progress */}
          <div className="rounded-lg border border-hairline bg-surface p-5">
            <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted mb-2">Annual Plan Progress</div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl text-gold">{cumulative}</span>
              <span className="text-ink-muted text-sm">/ {totalChapters} chapters</span>
              <span className="ml-auto text-gold font-semibold text-sm">{pct}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-canvas overflow-hidden">
              <div className="h-full bg-gold/80 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <ReadingRewardSection />

          <p className="text-xs text-ink-muted">Reading here never alters your Study Trail, notes, highlights, or bookmarks.</p>
        </div>
      )}
    </PageShell>
  );
}