import React from 'react';
import { Gift } from 'lucide-react';
import { useReadingReward } from '@/lib/useReadingReward';
import { Eyebrow } from '@/components/ui/study';

// Reading Reward qualification section. Qualification only — redemption is
// deferred. Founding members see a no-reward-needed message (lifetime Core).
export default function ReadingRewardSection() {
  const { reward, isFounding, threshold, amount, pct, loading } = useReadingReward();

  if (isFounding) {
    return (
      <div className="rounded-lg border border-hairline bg-surface p-5">
        <div className="flex items-center gap-2 mb-1">
          <Gift className="w-4 h-4 text-gold" />
          <Eyebrow>Reading Reward</Eyebrow>
        </div>
        <p className="text-ink text-sm">
          As a lifetime Scripture Builder member, your Core access doesn't require annual renewal — so no renewal reward applies here.
        </p>
      </div>
    );
  }

  if (loading || !reward) return null;

  const qualified = reward.status === 'qualified';

  return (
    <div className="rounded-lg border border-hairline bg-surface p-5">
      <div className="flex items-center gap-2 mb-2">
        <Gift className="w-4 h-4 text-gold" />
        <Eyebrow>{qualified ? 'Reading Reward Unlocked' : 'Reading Reward'}</Eyebrow>
      </div>
      {qualified ? (
        <div className="space-y-1.5">
          <p className="text-ink text-sm">You completed at least {threshold}% of your annual reading journey.</p>
          <p className="font-display text-gold text-lg">${amount} annual renewal credit earned.</p>
          <p className="text-ink-muted text-xs">Redemption will be available when renewal-credit support is enabled.</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <p className="font-display text-2xl text-gold">{pct}% complete</p>
          <p className="text-ink text-sm">Reach {threshold}% of your annual reading journey to unlock:</p>
          <p className="text-ink-muted text-sm">${amount} toward your next annual Scripture Builder renewal.</p>
        </div>
      )}
    </div>
  );
}