import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import PageShell from '@/components/PageShell';
import { Card, SectionLabel, OutlineButton, Chip } from '@/components/ui/study';
import { Check, Trash2, Star } from 'lucide-react';

export default function AdminFeedback() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState(null);
  const isAdmin = user?.role === 'admin';

  const load = async () => {
    setItems(await base44.entities.Feedback.list('-created_date', 100));
  };

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <PageShell eyebrow="Admin" title="Feedback inbox">
        <Card className="p-6 text-sm text-ink-muted">You do not have access to this page.</Card>
      </PageShell>
    );
  }

  const toggleStatus = async (id, status) => {
    await base44.entities.Feedback.update(id, { status });
    await load();
  };

  const remove = async (id) => {
    await base44.entities.Feedback.delete(id);
    toast({ title: 'Feedback deleted' });
    await load();
  };

  return (
    <PageShell eyebrow="Admin" title="Feedback inbox" intro="Feedback submitted by users of Bible Preceptor.">
      {items === null && <div className="h-24 rounded-lg bg-surface animate-pulse" />}
      {items !== null && items.length === 0 && <p className="text-ink-muted">No feedback yet.</p>}
      {items !== null && items.length > 0 && (
        <Card className="divide-y divide-hairline overflow-hidden">
          {items.map((f) => (
            <div key={f.id} className="bg-surface p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={f.status === 'new' ? 'personal' : 'muted'}>{f.status === 'new' ? 'New' : 'Seen'}</Chip>
                <Chip tone="muted">{f.category}</Chip>
                {f.rating ? (
                  <span className="text-gold text-sm flex items-center gap-0.5"><Star className="w-3.5 h-3.5 fill-current" />{f.rating}</span>
                ) : null}
                {f.scripture_ref && <span className="font-display text-gold text-sm">{f.scripture_ref}</span>}
                <span className="text-xs text-ink-muted ml-auto">{new Date(f.created_date).toLocaleString()}</span>
              </div>
              <p className="font-body text-ink whitespace-pre-wrap">{f.message}</p>
              <p className="text-xs text-ink-muted">From <span title={f.created_by_id}>{f.created_by_id ? `…${f.created_by_id.slice(-8)}` : 'unknown'}</span> · page <span className="text-ink">{f.page_path || '—'}</span></p>
              <div className="flex gap-2 pt-1">
                <OutlineButton onClick={() => toggleStatus(f.id, f.status === 'new' ? 'seen' : 'new')} className="h-9 text-sm gap-1">
                  <Check className="w-4 h-4" /> {f.status === 'new' ? 'Mark seen' : 'Mark new'}
                </OutlineButton>
                <OutlineButton onClick={() => remove(f.id)} className="h-9 text-sm gap-1">
                  <Trash2 className="w-4 h-4" /> Delete
                </OutlineButton>
              </div>
            </div>
          ))}
        </Card>
      )}
    </PageShell>
  );
}