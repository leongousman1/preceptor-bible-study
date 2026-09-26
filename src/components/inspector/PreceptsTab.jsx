import React from 'react';
import { MousePointerClick } from 'lucide-react';
import { useAllPrecepts } from '@/lib/useCurated';
import { parseReference, refCovers } from '@/lib/bible';
import EmptyHint from '@/components/inspector/EmptyHint';
import PreceptItem from '@/components/inspector/PreceptItem';
import ActiveChain from '@/components/inspector/ActiveChain';
import AddPreceptForm from '@/components/inspector/AddPreceptForm';

function Section({ title, items, dir, fromRef, empty }) {
  return (
    <section>
      <h3 className="text-[12px] uppercase tracking-[0.16em] text-ink-muted mb-2">{title} <span className="text-gold">({items.length})</span></h3>
      {items.length ? (
        <div className="space-y-2">{items.map((p) => <PreceptItem key={p.id} p={p} dir={dir} fromRef={fromRef} />)}</div>
      ) : (
        <p className="text-sm text-ink-muted">{empty}</p>
      )}
    </section>
  );
}

export default function PreceptsTab({ selRef }) {
  const all = useAllPrecepts();
  if (!selRef) return <><ActiveChain /><EmptyHint icon={MousePointerClick} title="No verse selected">Tap any verse to see its precepts, backlinks, and study actions.</EmptyHint></>;
  const r = parseReference(selRef);
  const out = all.filter((p) => refCovers(p.source, r.book, r.chapter, r.verse));
  const inc = all.filter((p) => refCovers(p.target, r.book, r.chapter, r.verse));

  return (
    <div className="space-y-6">
      <ActiveChain />
      <Section title="Supporting passages" items={out} dir="out" fromRef={selRef} empty="No precepts start from this verse yet." />
      <Section title="Referenced by" items={inc} dir="in" fromRef={selRef} empty="No precepts point to this verse yet." />
      <AddPreceptForm key={selRef} sourceRef={selRef} />
    </div>
  );
}