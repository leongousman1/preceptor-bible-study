import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useStudy } from '@/lib/StudyContext';
import { RESOURCE_META, UPGRADE_URL } from '@/lib/planPolicy';

// UpgradePrompt — the single centralized upgrade-limit state. Shown when a
// creation action is blocked by the Explorer capacity limit. Existing content
// is never hidden or deleted; only NEW creation above the limit is blocked.
export default function UpgradePrompt() {
  const { upgradePrompt, dismissUpgradePrompt } = useStudy();
  const open = !!upgradePrompt;
  const meta = upgradePrompt ? RESOURCE_META[upgradePrompt.resource] : null;
  const msg = meta && upgradePrompt ? meta.upgrade.replace('{n}', String(upgradePrompt.limit)) : '';

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) dismissUpgradePrompt(); }}>
      <DialogContent className="max-w-md bg-surface border-hairline text-ink">
        <DialogHeader>
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gold-muted border border-gold/30 mb-2">
            <Sparkles className="w-6 h-6 text-gold" />
          </div>
          <DialogTitle className="font-display text-ink">Upgrade to Scripture Builder</DialogTitle>
          <DialogDescription className="text-ink-muted">{msg}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-ink-muted">
          Your existing {meta ? meta.label.toLowerCase() : 'content'} stays fully available — you can keep searching, opening, editing, and using everything you've already built.
        </p>
        <DialogFooter>
          {UPGRADE_URL ? (
            <a href={UPGRADE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
              <Button className="bg-gold text-canvas hover:bg-gold/90">Upgrade to Scripture Builder</Button>
            </a>
          ) : (
            <Button onClick={dismissUpgradePrompt} className="bg-gold text-canvas hover:bg-gold/90">Got it</Button>
          )}
          <Button onClick={dismissUpgradePrompt} variant="outline" className="border-hairline text-ink hover:bg-surface-hover">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}