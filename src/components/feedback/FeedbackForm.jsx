import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { GoldButton } from '@/components/ui/study';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-base md:text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';

const CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'bug', label: 'Bug report' },
  { value: 'feature', label: 'Feature request' },
  { value: 'study', label: 'Study content' },
];

export default function FeedbackForm() {
  const { toast } = useToast();
  const [category, setCategory] = useState('general');
  const [message, setMessage] = useState('');
  const [ref, setRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    try {
      await base44.entities.Feedback.create({
        category,
        message: message.trim(),
        ref: ref.trim() || undefined,
      });
      setMessage('');
      setRef('');
      setCategory('general');
      toast({ title: 'Feedback sent', description: 'Thank you — your feedback was recorded.' });
    } catch (err) {
      toast({ title: 'Could not send feedback', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-2">
        <label htmlFor="fb-category" className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Category</label>
        <select id="fb-category" value={category} onChange={(e) => setCategory(e.target.value)} className={`${FIELD} h-11`}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <label htmlFor="fb-message" className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Your feedback</label>
        <textarea id="fb-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required placeholder="Tell us what's working, what's broken, or what you'd like next…" className={`${FIELD} py-2`} />
      </div>
      <div className="grid gap-2">
        <label htmlFor="fb-ref" className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Related passage (optional)</label>
        <input id="fb-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. John 1:1" className={`${FIELD} h-11`} />
      </div>
      <div className="flex justify-end">
        <GoldButton type="submit" disabled={!message.trim() || submitting} className="gap-2">
          <Send className="w-4 h-4" /> {submitting ? 'Sending…' : 'Send feedback'}
        </GoldButton>
      </div>
    </form>
  );
}