import React from 'react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import { parseReference, contextFor } from '@/lib/bible';

// Biblical Context surface (D-036 framework). Supersedes legacy S12.
// Context follows the Current selected verse; it never mutates the Study Trail.
const CONFIDENCE_LABEL = { HIGH: 'Clear', MEDIUM: 'Likely', LOW: 'Disputed', NOT_APPLICABLE: 'Not tied to one period' };

function Section({ label, children }) {
  return (
    <div>
      <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">{label}</div>
      <p className="font-body text-sm text-ink mt-1 leading-relaxed">{children}</p>
    </div>
  );
}

export default function S12Tab({ selRef }) {
  const { actions } = useStudy();
  const { eras, passageContexts } = useCurated();
  const r = selRef ? parseReference(selRef) : null;
  const recs = contextFor(passageContexts, r).filter((m) => (m.review_status || 'approved') === 'approved');
  const primary = recs.find((m) => m.storyline_era_id) || recs[0];
  const era = primary ? eras.find((e) => e.id === primary.storyline_era_id) : null;
  const activeEraId = era?.id;

  return (
    <div className="space-y-5">
      {!selRef && <p className="text-sm text-ink-muted">Select a verse to see where it sits in the biblical storyline.</p>}
      {selRef && !primary && (
        <div className="rounded-lg border border-hairline bg-canvas p-4">
          <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Context not yet mapped</div>
          <p className="text-sm text-ink mt-1">No approved Biblical Context record exists for {selRef} yet. Bible Preceptor never invents a context.</p>
          <button onClick={() => actions.goToChapter('Genesis', 2, 16)} className="mt-3 h-10 px-3 rounded-lg border border-hairline text-sm text-gold hover:bg-surface-hover">See a mapped example: Genesis 2:16</button>
        </div>
      )}
      {primary && era && (
        <div className="rounded-lg border border-gold/50 bg-gold-muted p-4 shadow-[0_0_40px_-16px_rgba(212,163,89,0.6)] space-y-3">
          <div className="text-[12px] uppercase tracking-[0.16em] text-gold">Biblical Context · {selRef}</div>
          <div>
            <div className="font-display text-[26px] leading-tight text-ink">{era.name}</div>
            <div className="text-xs text-ink-muted mt-0.5">{era.code} · {era.short_name}</div>
          </div>
          {primary.storyline_significance && <Section label="Storyline significance">{primary.storyline_significance}</Section>}
          {primary.historical_context && <Section label="Historical">{primary.historical_context}</Section>}
          {primary.literary_context && <Section label="Literary">{primary.literary_context}</Section>}
          {primary.canonical_location && <Section label="Canonical">{primary.canonical_location}</Section>}
          {primary.authority_scope && <Section label="Authority">{primary.authority_scope}</Section>}
          {primary.covenant_context && <Section label="Covenant">{primary.covenant_context}</Section>}
          {primary.composition_context && <Section label="Composition">{primary.composition_context}</Section>}
          {primary.people && <Section label="People">{primary.people}</Section>}
          {primary.location && <Section label="Location">{primary.location}</Section>}
          {Array.isArray(primary.secondary_relations) && primary.secondary_relations.length > 0 && (
            <div>
              <div className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Referenced Contexts</div>
              <ul className="mt-1 space-y-1">
                {primary.secondary_relations.map((rel, i) => (
                  <li key={i} className="text-sm text-ink">
                    <span className="text-gold">{rel.type.replace(/_/g, ' ')}</span> → {rel.target_ref}{rel.note ? <span className="text-ink-muted"> — {rel.note}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <span className="text-[11px] uppercase tracking-wider px-2 py-1 rounded-md bg-canvas border border-hairline text-ink-muted">{CONFIDENCE_LABEL[primary.confidence] || primary.confidence}</span>
            <span className="text-[11px] uppercase tracking-wider px-2 py-1 rounded-md bg-canvas border border-hairline text-ink-muted">Review: {primary.review_status}</span>
            {primary.corpus && <span className="text-[11px] uppercase tracking-wider px-2 py-1 rounded-md bg-canvas border border-hairline text-ink-muted">{primary.corpus}</span>}
          </div>
          {primary.source_notes && <p className="text-xs text-ink-muted italic">Basis: {primary.source_notes}</p>}
          <p className="text-xs text-ink-muted">Framework v{primary.framework_version} · rev {primary.record_revision ?? '—'}</p>
        </div>
      )}
      <ol className="space-y-1" aria-label="Biblical storyline eras">
        {eras.map((e) => (
          <li key={e.id} className={`rounded-lg px-3 py-2.5 flex gap-3 ${e.id === activeEraId ? 'bg-gold-muted border border-gold/50' : 'border border-transparent'}`}>
            <span className={`font-display w-10 shrink-0 ${e.id === activeEraId ? 'text-gold' : 'text-ink-muted'}`}>{e.code}</span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">{e.name}</div>
              <div className="text-xs text-ink-muted">{e.short_name}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}