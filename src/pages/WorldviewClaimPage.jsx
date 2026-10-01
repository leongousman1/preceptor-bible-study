import React, { useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Play, ArrowLeft } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { useStudy } from '@/lib/StudyContext';
import { useTopics, useClaims, useEvidence } from '@/lib/useWorldview';
import { parseReference } from '@/lib/bible';
import { GoldButton, SectionLabel } from '@/components/ui/study';
import EvidenceCard from '@/components/worldview/EvidenceCard';
import { track } from '@/lib/telemetry';

export default function WorldviewClaimPage() {
  const { topicSlug, claimId } = useParams();
  const navigate = useNavigate();
  const { actions } = useStudy();
  const { items, loading } = useTopics();
  const topic = items.find((t) => t.slug === topicSlug);
  const { items: claims } = useClaims(topic?.id);
  const claim = claims.find((c) => c.id === claimId);
  const { items: evidence, loading: evLoading } = useEvidence(claimId);

  const openedRef = useRef(false);
  useEffect(() => {
    if (!claim || openedRef.current) return;
    openedRef.current = true;
    track('worldview_claim_opened', { worldview_topic_id: topic?.id || null, worldview_claim_id: claim.id });
  }, [claim?.id]);
  const startStudy = (refStr) => {
    if (!refStr) return;
    track('worldview_study_started', { worldview_topic_id: topic?.id || null, worldview_claim_id: claim?.id || null });
    actions.startStudy(refStr, { cause: 'worldview-claim', worldviewTopicId: topic?.id, worldviewClaimId: claim?.id });
    navigate('/');
  };

  if (loading) return <PageShell eyebrow="Worldview"><div className="h-24 rounded-lg bg-surface animate-pulse" /></PageShell>;
  if (!claim) return <PageShell eyebrow="Worldview"><p className="text-ink-muted">Claim not found.</p></PageShell>;

  const startRef = Array.isArray(topic?.starting_scripture_refs) ? topic.starting_scripture_refs[0] : null;

  return (
    <PageShell eyebrow={`Worldview · ${topic?.title || ''}`} title={claim.title} intro={claim.claim_text}>
      <Link to={`/worldview/${topicSlug}`} className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-gold mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to {topic?.title}
      </Link>
      <div className="flex flex-wrap gap-2 mb-6">
        {startRef && <GoldButton onClick={() => startStudy(startRef)}><Play className="w-4 h-4" /> Start Study from {startRef}</GoldButton>}
      </div>
      <SectionLabel className="mb-3">Evidence</SectionLabel>
      {evLoading && <div className="h-16 rounded-lg bg-surface animate-pulse" />}
      {!evLoading && evidence.length === 0 && <p className="text-ink-muted">No evidence has been published for this claim yet.</p>}
      <div className="space-y-3">
        {evidence.map((e) => <EvidenceCard key={e.id} evidence={e} topicId={topic?.id} onOpenRef={(ref) => {
          const r = parseReference(ref); if (!r) return;
          actions.goToChapter(r.book, r.chapter, r.verse); navigate('/');
        }} />)}
      </div>
    </PageShell>
  );
}