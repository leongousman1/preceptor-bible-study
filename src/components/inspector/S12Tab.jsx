import React from 'react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import { parseReference, s12For } from '@/lib/bible';

export default function S12Tab({ selRef }) {
  const { actions } = useStudy();
  const { stages, mappings } = useCurated();
  const maps = s12For(mappings, selRef ? parseReference(selRef) : null);
  const active = new Set(maps.map((m) => m.stage_code));

  return (
    <div className="space-y-5">
      {!selRef && <p className="text-sm text-ink-muted">Select a verse to see where it sits in the covenant chronology.</p>}
      {selRef && maps.length === 0 && (
        <div className="rounded-lg border border-hairline bg-canvas p-4">
          <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Unmapped</div>
          <p className="text-sm text-ink mt-1">No approved S12 mapping exists for {selRef} yet. Bible Preceptor never invents a stage.</p>
          <button onClick={() => actions.goToChapter('Genesis', 2, 16)} className="mt-3 h-10 px-3 rounded-lg border border-hairline text-sm text-gold hover:bg-surface-hover">See a mapped example: Genesis 2:16</button>
        </div>
      )}
      {maps.map((m) => {
        const st = stages.find((s) => s.code === m.stage_code);
        return (
          <div key={m.id} className="rounded-lg border border-gold/50 bg-gold-muted p-4 shadow-[0_0_40px_-16px_rgba(212,163,89,0.6)]">
            <div className="text-[12px] uppercase tracking-[0.16em] text-gold">{m.relationship} stage · {selRef}</div>
            <div className="font-display text-[28px] leading-tight text-ink mt-1">{st?.code} — {st?.name}</div>
            {m.rationale && <p className="font-body text-sm text-ink mt-2 leading-relaxed">{m.rationale}</p>}
          </div>
        );
      })}
      <ol className="space-y-1" aria-label="S12 stages">
        {stages.map((s) => (
          <li key={s.id} className={`rounded-lg px-3 py-2.5 flex gap-3 ${active.has(s.code) ? 'bg-gold-muted border border-gold/50' : 'border border-transparent'}`}>
            <span className={`font-display w-9 shrink-0 ${active.has(s.code) ? 'text-gold' : 'text-ink-muted'}`}>{s.code}</span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">{s.name}</div>
              <div className="text-xs text-ink-muted">{s.anchor_range}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}