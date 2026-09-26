import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home, Route, Undo2 } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';

export default function StudyTrailBar() {
  const { state, actions } = useStudy();
  const { subjects, chains } = useCurated();
  const t = state.trail;

  if (!t) {
    return (
      <div className="border-b border-hairline px-5 md:px-12 py-3 text-sm text-ink-muted flex items-center gap-2">
        <Route className="w-4 h-4 text-gold shrink-0" />
        <span>No active study. Follow a precept, or begin a subject from the <Link to="/library" className="text-gold hover:underline underline-offset-4">Library</Link>.</span>
      </div>
    );
  }
  const subject = subjects.find((s) => s.id === t.subjectId);
  const chain = chains.find((c) => c.id === t.chainId);

  return (
    <div className="sticky top-0 z-10 bg-canvas/95 backdrop-blur border-b border-hairline px-4 md:px-12 py-3 space-y-2">
      <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
        <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-ink-muted">
          Origin <span className="font-display normal-case tracking-normal text-sm text-gold">{t.origin}</span>
          {subject && <span className="normal-case tracking-normal text-ink">· {subject.title}</span>}
          {chain && <span className="hidden lg:inline normal-case tracking-normal">· {chain.title}</span>}
        </div>
        <div className="ml-auto flex gap-2">
          <button onClick={actions.backOne} disabled={t.cursor === 0}
            className="h-10 px-3 rounded-lg border border-hairline text-sm flex items-center gap-1.5 hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none">
            <Undo2 className="w-4 h-4" /> Back one
          </button>
          <button onClick={actions.returnToOrigin} disabled={t.cursor === 0}
            className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 hover:bg-gold/90 disabled:opacity-40 disabled:pointer-events-none">
            <Home className="w-4 h-4" /> Return to Origin
          </button>
        </div>
      </div>
      <ol className="flex items-center gap-1 overflow-x-auto pb-1" aria-label="Study trail">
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
    </div>
  );
}