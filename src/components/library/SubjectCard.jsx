import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Play } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import { Card, SectionLabel, GoldButton, OutlineButton } from '@/components/ui/study';
import { track } from '@/lib/telemetry';

export default function SubjectCard({ subject, open, onToggle }) {
  const { state, actions } = useStudy();
  const { chains, subjects } = useCurated();
  const navigate = useNavigate();
  const own = chains.filter((c) => c.subject_id === subject.id);
  const related = subjects.filter((s) => (subject.related_subject_ids || []).includes(s.id));
  const chain = own[0];

  return (
    <Card className={open ? 'border-gold/50' : ''}>
      <button onClick={() => { if (!open) track('subject_opened', { subject_id: subject.id }); onToggle(); }} className="w-full text-left p-5 flex items-start gap-4">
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
              <SectionLabel className="mb-2">{c.title}</SectionLabel>
              <div className="flex flex-wrap items-center gap-2">
                {[c.steps?.[0]?.source_ref, ...(c.steps || []).map((s) => s.target_ref)].filter(Boolean).map((r, i) => (
                  <span key={r + i} className="px-3 h-9 rounded-lg bg-canvas border border-hairline text-sm flex items-center gap-2"><span className="font-display text-gold">{i + 1}</span>{r}</span>
                ))}
              </div>
            </div>
          ))}
          {related.length > 0 && <div className="text-sm text-ink-muted">Related: {related.map((r) => r.title).join(', ')}</div>}
          <div className="flex flex-wrap gap-2">
            <GoldButton onClick={() => { actions.startStudy(subject.anchor_ref, { subjectId: subject.id, chainId: chain?.id, cause: 'subject-anchor' }); navigate('/'); }}>
              <Play className="w-4 h-4" /> Begin study from anchor
            </GoldButton>
            {state.trail && (
              <OutlineButton onClick={() => { actions.continueTo(subject.anchor_ref, 'subject-anchor'); navigate('/'); }}>Open anchor in current study</OutlineButton>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}