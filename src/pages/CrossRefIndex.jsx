import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated, useAllPrecepts } from '@/lib/useCurated';
import { parseReference, startVerseRef } from '@/lib/bible';
import PageShell from '@/components/PageShell';

export default function CrossRefIndex() {
  const precepts = useAllPrecepts();
  const { subjects, isLoading } = useCurated();
  const { actions } = useStudy();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const ql = q.toLowerCase();
  const list = precepts.filter((p) => !ql || [p.source_ref, p.target_ref, p.explanation].some((t) => t?.toLowerCase().includes(ql)));
  const open = (ref) => { const r = parseReference(startVerseRef(ref)); actions.goToChapter(r.book, r.chapter, r.verse); navigate('/'); };

  return (
    <PageShell eyebrow="Cross-Ref Index" title="Precepts" intro="Every Scripture-to-Scripture relationship, curated and personal.">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by reference or explanation…"
        className="w-full h-12 px-4 mb-6 rounded-lg bg-surface border border-hairline text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold" />
      {isLoading && <div className="h-24 rounded-lg bg-surface animate-pulse" />}
      {!isLoading && list.length === 0 && <p className="text-ink-muted">No precepts found.</p>}
      <div className="rounded-lg border border-hairline divide-y divide-hairline overflow-hidden">
        {list.map((p) => (
          <div key={p.id} className="bg-surface p-4 flex flex-wrap items-center gap-3">
            <button onClick={() => open(p.source_ref)} className="font-display text-gold hover:underline underline-offset-4 min-h-11">{p.source_ref}</button>
            <ArrowRight className="w-4 h-4 text-ink-muted" />
            <button onClick={() => open(p.target_ref)} className="font-display text-ink hover:text-gold min-h-11">{p.target_ref}</button>
            <span className="text-xs text-ink-muted">{subjects.find((s) => s.id === p.subject_id)?.title}</span>
            <span className={`ml-auto text-[12px] uppercase tracking-wider px-2 py-1 rounded-md ${p.provenance === 'personal' ? 'border border-ember/50 text-ember' : 'bg-gold-muted text-gold'}`}>
              {p.provenance === 'personal' ? 'Personal' : 'Curated'}
            </span>
            {p.explanation && <p className="basis-full font-body text-sm text-ink-muted">{p.explanation}</p>}
          </div>
        ))}
      </div>
    </PageShell>
  );
}