import React from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';

// Destructive confirmation: deleting a saved copy requires a second click.
// Only the SavedTrail is removed; the Active Trail is never implicitly deleted.
export default function DeleteSavedStudyDialog({ savedTrail, activeRef, onClose, onDelete }) {
  const { toast } = useToast();
  if (!savedTrail) return null;

  const del = () => {
    onDelete(savedTrail.id);
    toast({
      title: 'Saved copy deleted',
      description: `Active study is still open: ${activeRef}`,
    });
    onClose();
  };

  return (
    <AlertDialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <AlertDialogContent className="bg-surface border-hairline text-ink">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{savedTrail.title}”?</AlertDialogTitle>
          <AlertDialogDescription className="text-ink-muted">
            This permanently deletes the saved copy of this study. Your active Study Trail will remain open unless you end it or start another study.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={del}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Delete Saved Study
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}