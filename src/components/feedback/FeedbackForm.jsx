import React, { useState } from 'react';
import { Send, Star } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { useStudy } from '@/lib/StudyContext';
import { verseRef } from '@/lib/bible';
import { GoldButton } from '@/components/ui/study';
import { cn } from '@/lib/utils';

const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-base md:text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';

const CATEGORIES = [
  { value: 'bug', label: 'Something is broken' },
  { value: 'feature', label: 'Feature suggestion' },
  { value: 'general', label: 'General feedback' },
];

export default function FeedbackForm({ onDone = undefined }) {
  const { state } = useStudy();
  const { toast } = useToast();
  const [category, setCategory] = useState('general');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const pagePath = window.location.pathname;
  const scriptureRef = pagePath === '/' && state.selected
    ? verseRef(state.reading.book, state.reading.chapter, state.selected)
    : null;

  const submit = async (e) => {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    try {
      await base44.entities.Feedback.create({
        category,
        message: message.trim(),
        rating: rating || undefined,
        page_path: pagePath,
        scripture_ref: scriptureRef || undefined,
      });
      setMessage('');
      setRating(0);
      setCategory('general');
      toast({ title: 'Feedback sent', description: 'Thank you — your feedback was recorded.' });
      onDone?.();
    } catch (err) {
      toast({ title: 'Could not send feedback', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-2">
        <label htmlFor="fb-category" className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Type</label>
        <select id="fb-category" value={category} onChange={(e) => setCategory(e.target.value)} className={`${FIELD} h-11`}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <label htmlFor="fb-message" className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Your feedback</label>
        <textarea id="fb-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required placeholder="Tell us what's working, what's broken, or what you'd like next…" className={`${FIELD} py-2`} />
      </div>
      <div className="grid gap-2">
        <label className="text-[12px] uppercase tracking-[0.16em] text-ink-muted">Rating (optional)</label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(rating === n ? 0 : n)} aria-label={`${n} star`} className={cn('p-1 rounded transition-colors', rating >= n ? 'text-gold' : 'text-ink-muted hover:text-gold')}>
              <Star className={cn('w-5 h-5', rating >= n && 'fill-current')} />
            </button>
          ))}
          {rating > 0 && <span className="text-sm text-ink-muted ml-2">{rating}/5</span>}
        </div>
      </div>
      {scriptureRef && (
        <p className="text-xs text-ink-muted">Regarding <span className="text-gold font-display">{scriptureRef}</span></p>
      )}
      <div className="flex justify-end">
        <GoldButton type="submit" disabled={!message.trim() || submitting} className="gap-2">
          <Send className="w-4 h-4" /> {submitting ? 'Sending…' : 'Send feedback'}
        </GoldButton>
      </div>
    </form>
  );
}