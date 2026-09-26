import React from 'react';
import { Compass } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import { s12For } from '@/lib/bible';

export default function S12Chip() {
  const { state, setInspectorTab, setInsightsOpen } = useStudy();
  const { stages, mappings } = useCurated();
  const { book, chapter } = state.reading;
  const r = state.selected ? { book, chapter, verse: state.selected } : null;
  const m = s12For(mappings, r)[0];
  const stage = m && stages.find((s) => s.code === m.stage_code);

  let label = 'Select a verse for S12 context';
  if (r) label = stage ? `${stage.code} — ${stage.name} · ${m.relationship}` : `S12 · Unmapped for ${book} ${chapter}:${r.verse}`;

  return (
    <button
      onClick={() => { setInspectorTab('s12'); setInsightsOpen(true); }}
      className={`mt-4 h-9 px-3 rounded-lg border text-[12px] uppercase tracking-[0.14em] flex items-center gap-2 ${
        stage ? 'border-gold/60 bg-gold-muted text-gold' : 'border-hairline text-ink-muted hover:text-ink'
      }`}
    >
      <Compass className="w-4 h-4" /> {label}
    </button>
  );
}