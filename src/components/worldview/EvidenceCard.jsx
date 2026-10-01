import React, { useEffect, useRef } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { Card, SectionLabel } from '@/components/ui/study';
import EvidenceEvaluationControl from '@/components/worldview/EvidenceEvaluationControl';
import { track } from '@/lib/telemetry';

const TYPE_LABEL = {
  SCRIPTURE: 'Scripture', PRECEPT_CONNECTION: 'Precept Connection', REASON_PHILOSOPHY: 'Reason / Philosophy',
  HISTORICAL_EVIDENCE: 'Historical', COMMENTARY: 'Commentary', USER_CONCLUSION: 'User Conclusion', AI_SUGGESTION: 'AI Suggestion',
};
const STANCE_LABEL = { SUPPORTS: 'Supports', CHALLENGES: 'Challenges', CONTEXTUAL: 'Contextual', NEUTRAL: 'Neutral' };
const STATE_LABEL = { CANDIDATE: 'Candidate', EXAMINED: 'Examined', UNRESOLVED: 'Unresolved' };

const stanceClass = {
  SUPPORTS: 'text-gold border-gold/40',
  CHALLENGES: 'text-ember border-ember/40',
  CONTEXTUAL: 'text-ink border-hairline',
  NEUTRAL: 'text-ink-muted border-hairline',
};
const stateClass = { CANDIDATE: 'text-ink-muted', EXAMINED: 'text-gold', UNRESOLVED: 'text-ember' };

export default function EvidenceCard({ evidence, onOpenRef, topicId }) {
  const ev = evidence;
  const isAI = ev.evidence_type === 'AI_SUGGESTION' || ev.provenance === 'ai-suggestion';
  const firedRef = useRef(false);
  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    const common = { worldview_topic_id: topicId || null, worldview_claim_id: ev.worldview_claim_id || null, evidence_type: ev.evidence_type || null, stance: ev.stance || null };
    if (ev.stance === 'CHALLENGES') track('worldview_objection_opened', common);
    else track('worldview_evidence_opened', common);
  }, []);
  const openScripture = () => {
    track('worldview_scripture_opened', { worldview_topic_id: topicId || null, worldview_claim_id: ev.worldview_claim_id || null });
    onOpenRef(ev.scripture_ref);
  };
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <span className="text-[11px] uppercase tracking-wider border border-hairline text-ink px-2 py-1 rounded">{TYPE_LABEL[ev.evidence_type] || ev.evidence_type}</span>
        <span className={`text-[11px] uppercase tracking-wider border px-2 py-1 rounded ${stanceClass[ev.stance] || ''}`}>{STANCE_LABEL[ev.stance] || ev.stance}</span>
        <span className={`text-[11px] uppercase tracking-wider ${stateClass[ev.investigation_state] || ''}`}>● {STATE_LABEL[ev.investigation_state] || ev.investigation_state}</span>
        {isAI && <span className="text-[11px] uppercase tracking-wider border border-ember/40 text-ember px-2 py-1 rounded inline-flex items-center gap-1"><Sparkles className="w-3 h-3" /> AI</span>}
      </div>
      <h4 className="font-display text-base text-ink">{ev.title}</h4>
      {ev.summary && <p className="text-sm text-ink-muted mt-1 leading-relaxed">{ev.summary}</p>}
      <div className="flex flex-wrap items-center gap-3 mt-3 text-xs">
        {ev.scripture_ref && (
          <button onClick={openScripture} className="inline-flex items-center gap-1 text-gold hover:underline">
            <BookOpen className="w-3 h-3" /> {ev.scripture_ref}
          </button>
        )}
        {ev.source_label && <span className="text-ink-muted">Source · {ev.source_label}</span>}
        {ev.counterevidence_for_id && <span className="text-ember">Challenges another evidence</span>}
      </div>
      {isAI && (
        <div className="mt-3 rounded-lg border border-ember/30 bg-ember/5 p-2 text-xs text-ink-muted">
          AI suggestion — not validated evidence. Review before accepting; it is never auto-approved.
        </div>
      )}
      <div className="mt-4 pt-3 border-t border-hairline">
        <SectionLabel className="mb-2">Your evaluation</SectionLabel>
        <EvidenceEvaluationControl evidenceId={ev.id} />
      </div>
    </Card>
  );
}