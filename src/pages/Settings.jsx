import React from 'react';
import { Slider } from '@/components/ui/slider';
import { useStudy } from '@/lib/StudyContext';
import PageShell from '@/components/PageShell';
import { Card, SectionLabel, OutlineButton } from '@/components/ui/study';
import { MessageSquare, Inbox, BookOpen, LogOut, Route, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FeedbackForm from '@/components/feedback/FeedbackForm';
import { useAuth } from '@/lib/AuthContext';

export default function Settings() {
  const { state, actions } = useStudy();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const size = state.settings.fontSize;
  const isAdmin = user?.role === 'admin';

  return (
    <PageShell eyebrow="Settings" title="Reading & Study">
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <SectionLabel>Passage text size</SectionLabel>
            <span className="text-gold font-semibold tabular-nums">{size}px</span>
          </div>
          <Slider value={[size]} min={16} max={26} step={1} onValueChange={([v]) => actions.setFontSize(v)} aria-label="Passage text size" />
          <p className="font-body text-ink mt-5" style={{ fontSize: size, lineHeight: 1.75 }}>In the beginning was the Word, and the Word was with God, and the Word was God.</p>
        </Card>
        <Card className="p-5 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <SectionLabel>Study trail</SectionLabel>
            <p className="text-sm text-ink mt-1">{state.trail ? `Active study from ${state.trail.origin} · ${state.trail.steps.length} steps` : 'No active study.'}</p>
          </div>
          <OutlineButton onClick={actions.clearTrail} disabled={!state.trail}>End current study</OutlineButton>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Route className="w-4 h-4 text-gold" />
            <SectionLabel>Saved trails</SectionLabel>
            <span className="text-sm text-ink-muted ml-auto">{state.savedTrails.length}</span>
          </div>
          {state.savedTrails.length === 0 ? (
            <p className="text-sm text-ink-muted">No saved trails yet. Use Save trail on the Study Trail bar to keep a path.</p>
          ) : (
            <div className="divide-y divide-hairline -mx-2">
              {state.savedTrails.map((st) => (
                <div key={st.id} className="flex items-center gap-3 px-2 py-2.5">
                  <div className="flex-1 min-w-0">
                    <div className="font-display text-gold truncate">{st.title}</div>
                    <div className="text-xs text-ink-muted truncate">From {st.origin} · {st.steps.length} steps</div>
                  </div>
                  <button onClick={() => { actions.reopenSavedTrail(st); navigate('/'); }} className="h-9 px-3 rounded-lg border border-hairline text-sm hover:bg-surface-hover">Open</button>
                  <button onClick={() => actions.deleteSavedTrail(st.id)} aria-label="Delete saved trail" className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ember hover:bg-surface-hover"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5 text-sm text-ink-muted space-y-2">
          <SectionLabel>Content</SectionLabel>
          <p>Scripture text: King James Version (public domain). Other translations appear once licensed.</p>
          <p>Curated precepts and S12 mappings come from the approved test fixture; unmapped passages are never given a made-up stage.</p>
          <p>Your notes, bookmarks, personal precepts, and study trail are saved to your account and follow you across devices.</p>
        </Card>
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-gold" />
            <SectionLabel>Share feedback</SectionLabel>
          </div>
          <FeedbackForm />
        </Card>
        {isAdmin && (
          <Card className="p-5 flex items-center gap-3">
            <Inbox className="w-4 h-4 text-gold" />
            <div className="flex-1">
              <SectionLabel>Admin</SectionLabel>
              <p className="text-sm text-ink mt-1">Review feedback submitted by users.</p>
            </div>
            <OutlineButton onClick={() => navigate('/admin/feedback')}>Open inbox</OutlineButton>
          </Card>
        )}
        {isAdmin && (
          <Card className="p-5 flex items-center gap-3">
            <BookOpen className="w-4 h-4 text-gold" />
            <div className="flex-1">
              <SectionLabel>Curated content</SectionLabel>
              <p className="text-sm text-ink mt-1">Edit subjects, precepts, chains, and biblical context mappings.</p>
            </div>
            <OutlineButton onClick={() => navigate('/admin/content')}>Open editor</OutlineButton>
          </Card>
        )}
        <Card className="p-5 flex items-center gap-3">
          <LogOut className="w-4 h-4 text-gold" />
          <div className="flex-1 min-w-0">
            <SectionLabel>Account</SectionLabel>
            <p className="text-sm text-ink mt-1 truncate">{user?.email || 'Signed in'}</p>
          </div>
          <OutlineButton onClick={() => logout()}>Sign out</OutlineButton>
        </Card>
      </div>
    </PageShell>
  );
}