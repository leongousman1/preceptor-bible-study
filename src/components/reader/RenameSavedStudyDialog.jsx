import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

// Renames the exact SavedTrail id passed in — reuses StudyContext.renameSavedTrail.
export default function RenameSavedStudyDialog({ savedTrail, onClose, onRename }) {
  const [val, setVal] = useState(savedTrail?.title || '');

  useEffect(() => { setVal(savedTrail?.title || ''); }, [savedTrail]);
  if (!savedTrail) return null;

  const submit = () => {
    const t = val.trim();
    if (t) onRename(savedTrail.id, t);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="bg-surface border-hairline text-ink">
        <DialogHeader>
          <DialogTitle>Rename Saved Study</DialogTitle>
          <DialogDescription className="text-ink-muted">
            Renames the saved copy. The Active Study Trail and its Scripture path are unchanged.
          </DialogDescription>
        </DialogHeader>
        <input
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') onClose(); }}
          aria-label="Saved study title"
          className="h-10 w-full px-3 rounded-lg bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-gold"
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!val.trim()}>Rename</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}