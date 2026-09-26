import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useStudy } from '@/lib/StudyContext';

export default function DeletePreceptButton({ id }) {
  const { actions } = useStudy();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button className="h-10 px-3 rounded-lg border border-hairline text-ink-muted hover:text-ember text-sm flex items-center gap-1.5">
          <Trash2 className="w-4 h-4" /> Delete
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-surface border-hairline text-ink">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">Delete this personal precept?</AlertDialogTitle>
          <AlertDialogDescription className="text-ink-muted">Scripture, curated precepts, and your study trail stay untouched.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-transparent border-hairline text-ink hover:bg-surface-hover">Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => actions.deletePrecept(id)} className="bg-ember text-canvas hover:bg-ember/90">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}