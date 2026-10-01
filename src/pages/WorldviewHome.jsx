import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '@/components/PageShell';
import { useTopics } from '@/lib/useWorldview';
import { Card } from '@/components/ui/study';
import { track } from '@/lib/telemetry';

export default function WorldviewHome() {
  const { items, loading } = useTopics();
  const firedRef = useRef(false);
  useEffect(() => { if (firedRef.current) return; firedRef.current = true; track('worldview_map_opened', {}); }, []);
  return (
    <PageShell eyebrow="Worldview" title="Big Questions" intro="Twelve foundational questions that frame a coherent Christian worldview. Each opens an investigation you can carry into the existing Study Trail — no second study engine.">
      {loading && <div className="h-24 rounded-lg bg-surface animate-pulse" />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((t) => (
          <Link key={t.id} to={`/worldview/${t.slug}`} className="block">
            <Card className="h-full p-5 hover:border-gold/50 transition-colors">
              <div className="flex items-start gap-3">
                <div className="font-display text-gold text-2xl leading-none w-8 shrink-0">{String(t.sort_order).padStart(2, '0')}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-lg text-ink">{t.title}</h2>
                    {t.is_showcase && <span className="text-[10px] uppercase tracking-wider border border-gold/40 text-gold px-1.5 py-0.5 rounded">Showcase</span>}
                  </div>
                  {t.intro && <p className="text-sm text-ink-muted mt-2 leading-relaxed">{t.intro}</p>}
                  {Array.isArray(t.starting_scripture_refs) && t.starting_scripture_refs.length > 0 && (
                    <div className="text-xs text-gold mt-3 break-words">Starts · {t.starting_scripture_refs.join(' · ')}</div>
                  )}
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}