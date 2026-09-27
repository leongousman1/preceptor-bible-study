import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { MessageSquare } from 'lucide-react';
import FeedbackForm from '@/components/feedback/FeedbackForm';

export default function FeedbackDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="h-9 w-9 shrink-0 rounded-lg border border-hairline text-ink-muted hover:text-gold hover:border-gold flex items-center justify-center transition-colors" aria-label="Send feedback">
          <MessageSquare className="w-4 h-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="bg-surface border-hairline text-ink max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-ink">Send feedback</DialogTitle>
          <DialogDescription className="text-ink-muted">Help us improve Bible Preceptor. Your feedback is sent to the team and saved to your account.</DialogDescription>
        </DialogHeader>
        <FeedbackForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}