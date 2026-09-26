import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Play } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';

export default function SubjectCard({ subject, open, onToggle }) {
  const { state, actions } = useStudy();
  const { chains, subjects } = useCurated();
  const navigate = useNavigate();
  const own = chains.filter((c) => c.subject_id === subject.id);
  const related = subjects.filter((s) => (subject.related_subject_ids || []).includes(s.id));
  const chain = own[0];

  return (
    <div className={`rounded-lg border bg-surface ${open ? 'border-gold/50' : 'border-hairline'}`}>
      <button onClick={onToggle} className="w-full text-left p-5 flex items-start gap-4">
        <div className="flex-1">
          <h2 className="font-display text-xl text-ink">{subject.title}</h2>
          <div className="text-sm text-ink-muted mt-1">Anchor · <span className="text-gold">{subject.anchor_ref}</span> · {own.length} chain{own.length === 1 ? '' : 's'}</div>
        </div>
        <ChevronDown className={`w-5 h-5 text-ink-muted mt-1 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-hairline pt-4">
          {subject.overview && <p className="font-body text-ink leading-relaxed">{subject.overview}</p>}
          {own.map((c) => (
            <div key={c.id}>
              <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted mb-2">{c.title}</div>
              <div className="flex flex-wrap items-center gap-2">
                {[c.steps?.[0]?.source_ref, ...(c.steps || []).map((s) => s.target_ref)].filter(Boolean).map((r, i) => (
                  <span key={r + i} className="px-3 h-9 rounded-lg bg-canvas border border-hairline text-sm flex items-center gap-2"><span className="font-display text-gold">{i + 1}</span>{r}</span>
                ))}
              </div>
            </div>
          ))}
          {related.length > 0 && <div className="text-sm text-ink-muted">Related: {related.map((r) => r.title).join(', ')}</div>}
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { actions.startStudy(subject.anchor_ref, { subjectId: subject.id, chainId: chain?.id, cause: 'subject-anchor' }); navigate('/'); }}
              className="h-11 px-4 rounded-lg bg-gold text-canvas font-semibold flex items-center gap-2"><Play className="w-4 h-4" /> Begin study from anchor</button>
            {state.trail && (
              <button onClick={() => { actions.continueTo(subject.anchor_ref, 'subject-anchor'); navigate('/'); }}
                className="h-11 px-4 rounded-lg border border-hairline text-ink hover:bg-surface-hover">Open anchor in current study</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}