import React, { useState } from 'react';
import { Search, Sparkles, Play, Pause, Square } from 'lucide-react';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { useStudy } from '@/lib/StudyContext';
import { verseRef } from '@/lib/bible';
import TranslationSelect from '@/components/layout/TranslationSelect';
import SearchResults from '@/components/search/SearchResults';
import { useAudioSessionStore } from '@/lib/audioSessionStore';

export default function MobileBottomBar() {
  const { state, setInsightsOpen } = useStudy();
  const selRef = state.selected ? verseRef(state.reading.book, state.reading.chapter, state.selected) : null;
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const audio = useAudioSessionStore();

  return (
    <>
      <div className="md:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-3 z-40 rounded-2xl border border-hairline bg-surface/95 backdrop-blur shadow-[0_12px_40px_rgba(0,0,0,0.6)] p-2 flex items-center gap-2">
        <button onClick={() => setSearchOpen(true)} aria-label="Search" className="w-12 h-12 rounded-xl flex items-center justify-center text-ink hover:bg-surface-hover">
          <Search className="w-5 h-5" />
        </button>
        <TranslationSelect className="h-12" />
        {audio.active ? (
          <div className="flex-1 h-12 rounded-xl bg-gold text-canvas flex items-center px-2 gap-2 shadow-[0_0_30px_-8px_rgba(212,163,89,0.7)] min-w-0">
            <button
              onClick={audio.state === 'playing' ? audio.onPause : audio.onResume}
              aria-label={audio.state === 'playing' ? 'Pause Bible audio' : 'Resume Bible audio'}
              className="w-9 h-9 rounded-lg bg-canvas/15 flex items-center justify-center shrink-0"
            >
              {audio.state === 'playing' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[11px] font-semibold truncate">{audio.chapterRef}{audio.currentVerse ? ` · v${audio.currentVerse}` : ''}</div>
              <div className="text-[9px] opacity-80 truncate">{audio.mode === 'media' ? 'Public-domain KJV audio' : 'Device voice fallback'}</div>
            </div>
            <button onClick={audio.onStop} aria-label="Stop Bible audio" className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0">
              <Square className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button onClick={() => setInsightsOpen(true)} aria-label={`Preceptor Insights${selRef ? ` · ${selRef}` : ''}`} className="flex-1 h-12 rounded-xl bg-gold text-canvas font-semibold flex items-center justify-center gap-2 shadow-[0_0_30px_-8px_rgba(212,163,89,0.7)]">
            <Sparkles className="w-5 h-5" /> Insights
          </button>
        )}
      </div>
      <Drawer open={searchOpen} onOpenChange={setSearchOpen}>
        <DrawerContent className="bg-surface border-hairline text-ink h-[85vh]">
          <DrawerTitle className="sr-only">Search</DrawerTitle>
          <div className="p-4 border-b border-hairline">
            <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Verse, subject, or phrase…" aria-label="Search"
              className="w-full h-12 px-4 rounded-lg bg-canvas border border-hairline text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {q.trim() ? <SearchResults query={q} onPick={() => { setSearchOpen(false); setQ(''); }} /> : <p className="px-4 py-4 text-sm text-ink-muted">Try “John 1:1”, “Identity of Christ”, or a phrase from this chapter.</p>}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}