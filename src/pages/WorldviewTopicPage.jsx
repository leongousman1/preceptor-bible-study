import React, { useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Play, BookOpen, ChevronRight } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { useStudy } from '@/lib/StudyContext';
import { useTopics, useClaims } from '@/lib/useWorldview';
import { parseReference } from '@/lib/bible';
import { Card, GoldButton, OutlineButton, SectionLabel } from '@/components/ui/study';
import { track } from '@/lib/telemetry';

export default function WorldviewTopicPage() {
  const { topicSlug } = useParams();
  const navigate = useNavigate();
  const { actions } = useStudy();
  const { items, loading } = useTopics();
  const topic = items.find((t) => t.slug === topicSlug);
  const { items: claims, loading: claimsLoading } = useClaims(topic?.id);

  const openedRef = useRef(false);
  useEffect(() => {
    if (!topic || openedRef.current) return;
    openedRef.current = true;
    track('worldview_topic_opened', { worldview_topic_id: topic.id });
  }, [topic?.id]);
  const openInReader = (refStr) => {
    const r = parseReference(refStr);
    if (!r) return;
    track('worldview_scripture_opened', { worldview_topic_id: topic?.id || null });
    actions.goToChapter(r.book, r.chapter, r.verse);
    navigate('/');
  };
  const startStudy = (refStr) => {
    if (!refStr) return;
    track('worldview_study_started', { worldview_topic_id: topic?.id || null });
    actions.startStudy(refStr, { cause: 'worldview-topic', worldviewTopicId: topic?.id, worldviewClaimId: null });
    navigate('/');
  };

  if (loading) return <PageShell eyebrow="Worldview"><div className="h-24 rounded-lg bg-surface animate-pulse" /></PageShell>;
  if (!topic) return <PageShell eyebrow="Worldview"><p className="text-ink-muted">Topic not found.</p></PageShell>;

  return (
    <PageShell eyebrow={`Worldview · ${topic.sort_order}/12`} title={topic.title} intro={topic.intro}>
      <div className="flex flex-wrap gap-2 mb-6">
        {Array.isArray(topic.starting_scripture_refs) && topic.starting_scripture_refs.map((ref) => (
          <OutlineButton key={ref} onClick={() => openInReader(ref)}><BookOpen className="w-4 h-4" /> {ref}</OutlineButton>
        ))}
        {Array.isArray(topic.starting_scripture_refs) && topic.starting_scripture_refs[0] && (
          <GoldButton onClick={() => startStudy(topic.starting_scripture_refs[0])}><Play className="w-4 h-4" /> Start Study</GoldButton>
        )}
      </div>
      <SectionLabel className="mb-3">Investigative Claims</SectionLabel>
      {claimsLoading && <div className="h-16 rounded-lg bg-surface animate-pulse" />}
      {!claimsLoading && claims.length === 0 && (
        <Card className="p-5">
          <p className="text-ink">This question is ready to study.</p>
          <p className="text-sm text-ink-muted mt-1">Start with Scripture and build your own investigation.</p>
          {Array.isArray(topic.starting_scripture_refs) && topic.starting_scripture_refs[0] && (
            <div className="mt-3"><GoldButton onClick={() => startStudy(topic.starting_scripture_refs[0])}><Play className="w-4 h-4" /> Start Study</GoldButton></div>
          )}
        </Card>
      )}
      <div className="space-y-3">
        {claims.map((c) => (
          <Link key={c.id} to={`/worldview/${topic.slug}/${c.id}`} className="block">
            <Card className="p-5 hover:border-gold/50 transition-colors">
              <div className="text-xs text-ink-muted mb-1">Claim {c.sort_order || ''}</div>
              <h3 className="font-display text-lg text-ink">{c.title}</h3>
              <p className="text-sm text-ink-muted mt-1 leading-relaxed">{c.claim_text}</p>
              <div className="text-xs text-gold mt-3 inline-flex items-center gap-1">Investigate <ChevronRight className="w-3 h-3" /></div>
            </Card>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}