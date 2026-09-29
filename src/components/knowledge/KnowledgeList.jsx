import React, { useState, useEffect } from 'react';
import { useStudy } from '@/lib/StudyContext';
import { Card } from '@/components/ui/study';
import ReviewDialog from '@/components/knowledge/ReviewDialog';

// Notes page -> Conclusions tab. Also auto-opens review when a search result
// requested one (state.knowledgeReviewId).
export default function KnowledgeList() {
  const { state, actions } = useStudy();
  const [reviewId, setReviewId] = useState(null);

  useEffect(() => {
    if (state.knowledgeReviewId) {
      setReviewId(state.knowledgeReviewId);
      actions.clearKnowledgeReview();
    }
  }, [state.knowledgeReviewId]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = (state.savedKnowledge || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));

  if (items.length === 0) {
    return <p className="text-sm text-ink-muted">No saved knowledge yet. Use the Conclude tab in the Reader to save a conclusion.</p>;
  }

  return (
    <>
      <Card className="divide-y divide-hairline overflow-hidden">
        {items.map((k) => (
          <div key={k.id} className="bg-surface p-4 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-display text-gold">{k.title}</div>
              <div className="text-xs text-ink-muted mt-0.5">{k.origin_ref} · {k.interpretive_confidence} · provenance: {k.provenance}</div>
              {k.conclusion && <div className="text-sm text-ink mt-1 line-clamp-2 font-body">{k.conclusion}</div>}
              <div className="flex flex-wrap gap-2 mt-2">
                <button onClick={() => setReviewId(k.id)} className="h-8 px-3 rounded-lg bg-gold text-canvas text-xs font-semibold">Review</button>
                <button onClick={() => actions.deleteKnowledge(k.id)} className="h-8 px-3 rounded-lg border border-hairline text-xs text-ink-muted hover:text-ember">Delete</button>
                {k.last_reviewed_at && <span className="text-xs text-ink-muted self-center">Reviewed {new Date(k.last_reviewed_at).toLocaleDateString()}</span>}
              </div>
            </div>
          </div>
        ))}
      </Card>
      {reviewId && <ReviewDialog knowledgeId={reviewId} onClose={() => setReviewId(null)} />}
    </>
  );
}