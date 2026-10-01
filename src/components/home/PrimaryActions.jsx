import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, Library, Compass } from 'lucide-react';
import { useReadingPlan } from '@/lib/useReadingPlan';

// Compact primary-actions strip on the home/Study surface. Exactly three
// entry points; Read Today is primary (gold, first). Progress context reuses
// the existing ReadingPlan context — no extra fetch, no state mutation.
export default function PrimaryActions() {
  const navigate = useNavigate();
  const { plan } = useReadingPlan();
  const assigned = plan?.today_assigned || [];
  const completed = plan?.today_completed || [];
  const doneCount = completed.length;
  const allDone = assigned.length > 0 && doneCount >= assigned.length;

  const readLine = !plan
    ? 'Continue your daily Scripture reading.'
    : allDone
      ? "Today's reading complete."
      : assigned.length
        ? `${doneCount} of ${assigned.length} chapters complete today`
        : 'Continue your daily Scripture reading.';

  return (
    <div className="px-4 md:px-12 pt-4 max-w-3xl">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Read Today — primary, first position */}
        <button onClick={() => navigate('/read')}
          className="text-left rounded-lg bg-gold text-canvas p-3.5 hover:bg-gold/90 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <CalendarCheck className="w-4 h-4 shrink-0" />
            <span className="font-display text-base leading-none">Read Today</span>
          </div>
          <p className="text-[13px] text-canvas/80 leading-snug">{readLine}</p>
        </button>
        {/* Study a Subject — secondary */}
        <button onClick={() => navigate('/library')}
          className="text-left rounded-lg border border-hairline bg-surface p-3.5 hover:bg-surface-hover transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <Library className="w-4 h-4 text-gold shrink-0" />
            <span className="font-display text-base text-ink leading-none">Study a Subject</span>
          </div>
          <p className="text-[13px] text-ink-muted leading-snug">Build a Scripture study around a subject or doctrine.</p>
        </button>
        {/* Investigate a Big Question — secondary */}
        <button onClick={() => navigate('/worldview')}
          className="text-left rounded-lg border border-hairline bg-surface p-3.5 hover:bg-surface-hover transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <Compass className="w-4 h-4 text-gold shrink-0" />
            <span className="font-display text-base text-ink leading-none">Investigate a Big Question</span>
          </div>
          <p className="text-[13px] text-ink-muted leading-snug">Explore one of the 12 foundational worldview questions.</p>
        </button>
      </div>
    </div>
  );
}