import React from 'react';
import { Compass } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import { contextFor, parseReference } from '@/lib/bible';

// Compact Biblical Context chip. Shows the Current verse's storyline era.
export default function S12Chip() {
  const { state, setInspectorTab, setInsightsOpen } = useStudy();
  const { eras, passageContexts } = useCurated();
  const { book, chapter } = state.reading;
  const r = state.selected ? { book, chapter, verse: state.selected } : null;
  const recs = contextFor(passageContexts, r).filter((m) => (m.review_status || 'approved') === 'approved');
  const era = recs[0]?.storyline_era_id ? eras.find((e) => e.id === recs[0].storyline_era_id) : null;

  let label, tone;
  if (!r) { label = 'Context — Select a verse'; tone = 'muted'; }
  else if (era) { label = `Context: ${era.short_name}`; tone = 'gold'; }
  else { label = 'Context — Unmapped'; tone = 'muted'; }

  return (
    <button
      onClick={() => { setInspectorTab('s12'); setInsightsOpen(true); }}
      className={`mt-4 h-9 px-3 rounded-lg border text-[12px] uppercase tracking-[0.14em] flex items-center gap-2 ${
        tone === 'gold' ? 'border-gold/60 bg-gold-muted text-gold' : 'border-hairline text-ink-muted hover:text-ink hover:border-gold/40'
      }`}
    >
      <Compass className="w-4 h-4" /> {label}
    </button>
  );
}