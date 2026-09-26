import React from 'react';
import { Slider } from '@/components/ui/slider';
import { useStudy } from '@/lib/StudyContext';
import PageShell from '@/components/PageShell';

export default function Settings() {
  const { state, actions } = useStudy();
  const size = state.settings.fontSize;

  return (
    <PageShell eyebrow="Settings" title="Reading & Study">
      <div className="space-y-4">
        <section className="rounded-lg border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Passage text size</h2>
            <span className="text-gold font-semibold tabular-nums">{size}px</span>
          </div>
          <Slider value={[size]} min={16} max={26} step={1} onValueChange={([v]) => actions.setFontSize(v)} aria-label="Passage text size" />
          <p className="font-body text-ink mt-5" style={{ fontSize: size, lineHeight: 1.75 }}>In the beginning was the Word, and the Word was with God, and the Word was God.</p>
        </section>
        <section className="rounded-lg border border-hairline bg-surface p-5 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <h2 className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Study trail</h2>
            <p className="text-sm text-ink mt-1">{state.trail ? `Active study from ${state.trail.origin} · ${state.trail.steps.length} steps` : 'No active study.'}</p>
          </div>
          <button onClick={actions.clearTrail} disabled={!state.trail} className="h-11 px-4 rounded-lg border border-hairline text-sm hover:bg-surface-hover disabled:opacity-40">End current study</button>
        </section>
        <section className="rounded-lg border border-hairline bg-surface p-5 text-sm text-ink-muted space-y-2">
          <h2 className="text-[12px] uppercase tracking-[0.16em]">Content</h2>
          <p>Scripture text: King James Version (public domain). Other translations appear once licensed.</p>
          <p>Curated precepts and S12 mappings come from the approved test fixture; unmapped passages are never given a made-up stage.</p>
          <p>Your notes, bookmarks, personal precepts, and study trail are stored privately on this device.</p>
        </section>
      </div>
    </PageShell>
  );
}