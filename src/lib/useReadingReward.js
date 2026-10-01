import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useEntitlement } from '@/lib/EntitlementContext';
import { useReadingPlan, TOTAL_CHAPTERS } from '@/lib/useReadingPlan';
import { PLAN, READING_REWARD_THRESHOLD, READING_REWARD_AMOUNT } from '@/lib/planPolicy';

// One qualification period = one membership year (plan start + 365 days).
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

// useReadingReward — the qualification layer. Derives completion % from the
// existing ReadingPlan (single source of truth; no second progress system) and
// keeps ONE owner-scoped ReadingReward record in sync. Idempotent: once a
// reward exists for the current plan it is updated, never duplicated.
export function useReadingReward() {
  const { user } = useAuth();
  const { plan } = useEntitlement();
  const { plan: readingPlan } = useReadingPlan();
  const [reward, setReward] = useState(null);
  const [loading, setLoading] = useState(true);
  const rewardIdRef = useRef(null);
  const syncingRef = useRef(false);
  const isFounding = plan === PLAN.FOUNDING_SCRIPTURE_BUILDER;

  // When the reading plan itself is reset/replaced, drop the cached reward so a
  // fresh reward is created for the new plan (this is the only legitimate
  // downgrade path — recalculation noise never downgrades an existing qualified reward).
  useEffect(() => {
    rewardIdRef.current = null;
    setReward(null);
  }, [readingPlan?.id]);

  useEffect(() => {
    if (!user?.id || !readingPlan?.id || isFounding) { setLoading(false); return; }
    if (syncingRef.current) return;
    const cumulative = readingPlan.completed_chapters_count || 0;
    const pct = TOTAL_CHAPTERS ? Math.round((cumulative / TOTAL_CHAPTERS) * 100) : 0;
    const qualified = pct >= READING_REWARD_THRESHOLD;
    const start = readingPlan.start_date || Date.now();

    syncingRef.current = true;
    (async () => {
      try {
        let r = null;
        if (rewardIdRef.current) {
          r = await base44.entities.ReadingReward.get(rewardIdRef.current);
        } else {
          const list = await base44.entities.ReadingReward.filter({ reading_plan_id: readingPlan.id });
          r = list && list[0] ? list[0] : null;
        }
        if (!r) {
          r = await base44.entities.ReadingReward.create({
            reading_plan_id: readingPlan.id,
            qualification_period_start: start,
            qualification_period_end: start + YEAR_MS,
            completion_percentage: pct,
            qualification_threshold: READING_REWARD_THRESHOLD,
            reward_amount: READING_REWARD_AMOUNT,
            status: qualified ? 'qualified' : 'tracking',
            qualified_at: qualified ? Date.now() : null,
          });
        } else {
          rewardIdRef.current = r.id;
          const patch = { completion_percentage: pct };
          // One-way escalation: tracking -> qualified only. Never downgrade on noise.
          if (qualified && r.status === 'tracking') { patch.status = 'qualified'; patch.qualified_at = Date.now(); }
          const pctChanged = patch.completion_percentage !== r.completion_percentage;
          const statusChanged = !!patch.status;
          if (pctChanged || statusChanged) r = await base44.entities.ReadingReward.update(r.id, patch);
        }
        rewardIdRef.current = r.id;
        setReward(r);
      } catch (e) {
        console.error('Reading reward sync failed:', e);
      } finally {
        syncingRef.current = false;
        setLoading(false);
      }
    })();
  }, [user?.id, readingPlan?.id, readingPlan?.completed_chapters_count, isFounding]);

  const pct = TOTAL_CHAPTERS && readingPlan ? Math.round(((readingPlan.completed_chapters_count || 0) / TOTAL_CHAPTERS) * 100) : 0;
  return { reward, loading, isFounding, threshold: READING_REWARD_THRESHOLD, amount: READING_REWARD_AMOUNT, pct };
}