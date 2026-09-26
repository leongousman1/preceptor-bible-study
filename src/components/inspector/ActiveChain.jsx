import React from 'react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';

export default function ActiveChain() {
  const { state, actions } = useStudy();
  const { chains } = useCurated();
  const chain = chains.find((c) => c.id === state.trail?.chainId);
  if (!chain) return null;
  const steps = [...(chain.steps || [])].sort((a, b) => a.order - b.order);
  const nodes = steps.length ? [steps[0].source_ref, ...steps.map((s) => s.target_ref)] : [];
  const current = state.trail.steps[state.trail.cursor]?.ref;

  return (
    <section className="rounded-lg border border-gold/40 bg-gold-muted/60 p-4">
      <div className="text-[12px] uppercase tracking-[0.16em] text-gold">Active precept chain</div>
      <div className="font-display text-ink mt-1">{chain.title}</div>
      <ol className="mt-3 space-y-1">
        {nodes.map((ref, i) => (
          <li key={ref + i}>
            <button onClick={() => actions.continueTo(ref, 'chain')} aria-current={ref === current ? 'step' : undefined}
              className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm text-left ${ref === current ? 'bg-canvas text-gold border border-gold/50' : 'text-ink hover:bg-canvas/60'}`}>
              <span className="font-display text-gold w-5 tabular-nums">{i + 1}</span> {ref}
              {ref === current && <span className="ml-auto text-[12px] uppercase tracking-wider">Here</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}