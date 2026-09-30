import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useCurated } from '@/lib/useCurated';
import PageShell from '@/components/PageShell';
import SubjectCard from '@/components/library/SubjectCard';
import PersonalSubjectSection from '@/components/library/PersonalSubjectSection';

export default function Library() {
  const { subjects, isLoading } = useCurated();
  const [q, setQ] = useState('');
  const [openSlug, setOpenSlug] = useState(new URLSearchParams(window.location.search).get('s'));
  const [openPersonalId, setOpenPersonalId] = useState(null);
  const ql = q.toLowerCase();
  const list = subjects.filter((s) => !ql || [s.title, s.overview, ...(s.aliases || [])].some((t) => t?.toLowerCase().includes(ql)));

  return (
    <PageShell eyebrow="Library" title="Subjects" intro="Enter Scripture through a doctrine or theme. Beginning a subject sets its anchor as your study origin.">
      <div className="relative mb-6">
        <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search subjects or aliases…" aria-label="Search subjects"
          className="w-full h-12 pl-10 pr-3 rounded-lg bg-surface border border-hairline text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold" />
      </div>
      <PersonalSubjectSection openId={openPersonalId} onToggle={setOpenPersonalId} />
      <div className="pt-6 border-t border-hairline mt-6">
        <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted mb-3">Curated Subjects</div>
        {isLoading && <div className="h-24 rounded-lg bg-surface animate-pulse" />}
        {!isLoading && list.length === 0 && <p className="text-ink-muted">No subjects match “{q}”.</p>}
        <div className="space-y-3">
          {list.map((s) => (
            <SubjectCard key={s.id} subject={s} open={openSlug === s.slug} onToggle={() => setOpenSlug(openSlug === s.slug ? null : s.slug)} />
          ))}
        </div>
      </div>
    </PageShell>
  );
}