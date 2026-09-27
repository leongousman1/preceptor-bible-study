import React from 'react';
import { Slider } from '@/components/ui/slider';
import { useStudy } from '@/lib/StudyContext';
import PageShell from '@/components/PageShell';
import { Card, SectionLabel, OutlineButton } from '@/components/ui/study';

export default function Settings() {
  const { state, actions } = useStudy();
  const size = state.settings.fontSize;

  return (
    <PageShell eyebrow="Settings" title="Reading & Study">
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <SectionLabel>Passage text size</SectionLabel>
            <span className="text-gold font-semibold tabular-nums">{size}px</span>
          </div>
          <Slider value={[size]} min={16} max={26} step={1} onValueChange={([v]) => actions.setFontSize(v)} aria-label="Passage text size" />
          <p className="font-body text-ink mt-5" style={{ fontSize: size, lineHeight: 1.75 }}>In the beginning was the Word, and the Word was with God, and the Word was God.</p>
        </Card>
        <Card className="p-5 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <SectionLabel>Study trail</SectionLabel>
            <p className="text-sm text-ink mt-1">{state.trail ? `Active study from ${state.trail.origin} · ${state.trail.steps.length} steps` : 'No active study.'}</p>
          </div>
          <OutlineButton onClick={actions.clearTrail} disabled={!state.trail}>End current study</OutlineButton>
        </Card>
        <Card className="p-5 text-sm text-ink-muted space-y-2">
          <SectionLabel>Content</SectionLabel>
          <p>Scripture text: King James Version (public domain). Other translations appear once licensed.</p>
          <p>Curated precepts and S12 mappings come from the approved test fixture; unmapped passages are never given a made-up stage.</p>
          <p>Your notes, bookmarks, personal precepts, and study trail are saved to your account and follow you across devices.</p>
        </Card>
      </div>
    </PageShell>
  );
}