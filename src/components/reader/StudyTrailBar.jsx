import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home, Plus, Route, Undo2, BookOpen, CornerUpLeft, Lightbulb, X } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import SaveStudyControl from '@/components/reader/SaveStudyControl';

export default function StudyTrailBar() {
  const { state, actions, knowledgeHandoff, dismissKnowledgeHandoff } = useStudy();
  const { subjects, chains } = useCurated();
  const savedTrails = state.savedTrails || [];
  const t = state.trail;
  const r = state.reading;
  const v = state.selected;
  const readerRef = r?.book ? (v ? `${r.book} ${r.chapter}:${v}` : `${r.book} ${r.chapter}`) : null;
  const startNew = () => actions.startStudy(readerRef, { cause: 'reader-start' });

  if (!t) {
    return (
      <div className="border-b border-hairline px-4 md:px-12 py-2.5 flex items-center gap-2.5 text-[13px] flex-wrap">
        <Route className="w-4 h-4 text-ink-muted shrink-0" />
        <span className="text-[11px] uppercase tracking-[0.16em] text-ink-muted">Active Study</span>
        <span className="text-hairline">—</span>
        <span className="text-ink-muted">No active study</span>
        <span className="text-hairline">·</span>
        <Link to="/library" className="text-gold hover:underline underline-offset-4">Start from Subjects</Link>
        <div className="ml-auto">
          <button onClick={startNew} disabled={!readerRef}
            className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 hover:bg-gold/90 disabled:opacity-40 disabled:pointer-events-none">
            <Plus className="w-4 h-4" /> Start New Study
          </button>
        </div>
      </div>
    );
  }

  const activeRef = t.steps[t.cursor]?.ref || t.origin;
  const savedTrail = t.savedTrailId ? savedTrails.find((s) => s.id === t.savedTrailId) : null;
  const isSaved = !!savedTrail;
  const subject = subjects.find((s) => s.id === t.subjectId);
  const chain = chains.find((c) => c.id === t.chainId);
  const mismatch = !!readerRef && readerRef !== activeRef;
  const viewActive = () => actions.jumpToStep(t.cursor);

  return (
    <div className="sticky top-0 z-10 bg-canvas/95 backdrop-blur border-b border-hairline px-4 md:px-12 py-2.5 space-y-2">
      <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-[13px]">
        <Route className="w-4 h-4 text-gold shrink-0" />
        <span className="text-ink-muted">Active Study:</span>
        <span className="font-display text-gold">{t.origin}</span>
        <span
          className={`text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-md ${isSaved ? 'bg-gold-muted text-gold' : 'border border-hairline text-ink-muted'}`}
          title={isSaved ? `Saved as “${savedTrail.title}”` : 'No saved copy yet'}
        >
          {isSaved ? 'Saved' : 'Not Saved'}
        </span>
        <span className="text-hairline">·</span>
        <span className="text-ink-muted">Step {t.cursor + 1} of {t.steps.length}</span>
        {chain && <><span className="text-hairline hidden lg:inline">·</span><span className="text-ink-muted hidden lg:inline">{chain.title}</span></>}
        {/* Mobile compact primary row: Back | Origin | Save */}
        <div className="ml-auto flex gap-2 md:hidden">
          <button onClick={actions.backOne} disabled={t.cursor === 0} aria-label="Back one"
            className="h-10 px-3 rounded-lg border border-hairline text-sm flex items-center gap-1.5 hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none">
            <Undo2 className="w-4 h-4" /> Back
          </button>
          <button onClick={actions.returnToOrigin} disabled={t.cursor === 0} aria-label="Return to Origin"
            className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 hover:bg-gold/90 disabled:opacity-40 disabled:pointer-events-none">
            <Home className="w-4 h-4" /> Origin
          </button>
          <SaveStudyControl />
        </div>
        {/* Desktop full action row (unchanged behavior) */}
        <div className="hidden md:flex ml-auto gap-2 flex-wrap">
          <button onClick={startNew} disabled={!readerRef}
            className="h-10 px-3 rounded-lg border border-gold/60 text-gold text-sm font-semibold flex items-center gap-1.5 hover:bg-gold-muted disabled:opacity-40 disabled:pointer-events-none">
            <Plus className="w-4 h-4" /> Start New Study
          </button>
          <button onClick={actions.backOne} disabled={t.cursor === 0}
            className="h-10 px-3 rounded-lg border border-hairline text-sm flex items-center gap-1.5 hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none">
            <Undo2 className="w-4 h-4" /> Back one
          </button>
          <button onClick={actions.returnToOrigin} disabled={t.cursor === 0}
            className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 hover:bg-gold/90 disabled:opacity-40 disabled:pointer-events-none">
            <Home className="w-4 h-4" /> Return to Origin
          </button>
          <SaveStudyControl />
          <button onClick={actions.focusConclude}
            className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 hover:bg-gold/90">
            <Lightbulb className="w-4 h-4" /> Save What You Learned
          </button>
        </div>
      </div>

      {mismatch && (
        <div className="flex items-center gap-2 flex-wrap text-[13px] rounded-lg border border-ember/30 bg-ember/5 px-3 py-2">
          <BookOpen className="w-4 h-4 text-ember shrink-0" />
          <span className="text-ink">Viewing <span className="font-medium">{readerRef}</span></span>
          <span className="text-hairline">·</span>
          <span className="text-ink-muted">Active Study: <span className="text-gold">{activeRef}</span></span>
          <div className="ml-auto flex gap-2">
            <button onClick={startNew} disabled={!readerRef}
              className="h-8 px-3 rounded-lg bg-gold text-canvas text-xs font-semibold flex items-center gap-1.5 hover:bg-gold/90 disabled:opacity-40 disabled:pointer-events-none">
              <Plus className="w-3.5 h-3.5" /> Start New Study Here
            </button>
            <button onClick={viewActive}
              className="h-8 px-3 rounded-lg border border-hairline text-xs flex items-center gap-1.5 hover:bg-surface-hover">
              <CornerUpLeft className="w-3.5 h-3.5" /> Return to Active Study
            </button>
          </div>
        </div>
      )}

      <div className="hidden md:block text-[12px] text-ink-muted">
        Your Study Trail remembers where you went. Saved Knowledge remembers what you learned.
      </div>

      {knowledgeHandoff && (
        <div className="flex items-center gap-2 flex-wrap text-[13px] rounded-lg border border-gold/40 bg-gold-muted px-3 py-2">
          <Lightbulb className="w-4 h-4 text-gold shrink-0" />
          <span className="text-ink">Study saved. Next, capture what you learned.</span>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={actions.focusConclude}
              className="h-8 px-3 rounded-lg bg-gold text-canvas text-xs font-semibold flex items-center gap-1.5 hover:bg-gold/90">
              <Lightbulb className="w-3.5 h-3.5" /> Save What You Learned
            </button>
            <button onClick={dismissKnowledgeHandoff} aria-label="Dismiss" className="text-ink-muted hover:text-ink">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <ol className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto pb-1" aria-label="Study trail">
          {t.steps.map((st, i) => (
            <li key={st.ref} className="flex items-center gap-1 shrink-0">
              {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-hairline" />}
              <button onClick={() => actions.jumpToStep(i)} aria-current={i === t.cursor ? 'step' : undefined}
                className={`h-9 px-3 rounded-lg text-sm whitespace-nowrap ${i === t.cursor ? 'bg-gold-muted text-gold border border-gold/50' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`}>
                {st.ref}
              </button>
            </li>
          ))}
        </ol>
        <button onClick={startNew} disabled={!readerRef} aria-label="Start New Study"
          className="md:hidden shrink-0 h-9 px-2.5 rounded-lg border border-hairline text-xs flex items-center gap-1 text-ink-muted hover:text-gold hover:border-gold/50 disabled:opacity-40 disabled:pointer-events-none">
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>
    </div>
  );
}