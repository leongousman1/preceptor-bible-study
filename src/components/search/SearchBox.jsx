import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useStudy } from '@/lib/StudyContext';
import { useChapter } from '@/lib/useChapter';
import { BOOKS, parseReference } from '@/lib/bible';
import SearchResults from '@/components/search/SearchResults';

export default function SearchBox() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state, actions } = useStudy();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [pickBook, setPickBook] = useState(state.reading.book);
  const [pickChapter, setPickChapter] = useState(state.reading.chapter || 1);
  const [pickVerse, setPickVerse] = useState(state.reading.verse || 1);
  const selectedBook = BOOKS.find((b) => b.name === pickBook) || BOOKS[0];
  const { data: pickerChapterData } = useChapter(pickBook, pickChapter);
  const verseCount = pickerChapterData?.verses?.length || 1;

  useEffect(() => {
    if (pickVerse > verseCount) setPickVerse(1);
  }, [verseCount, pickVerse]);

  const openPassage = (book, chapter, verse) => {
    actions.goToChapter(book, Number(chapter), Number(verse) || 1, { mode: 'general' });
    setOpen(false);
    setQ('');
    navigate('/');
  };

  const submitTypedReference = () => {
    const ref = parseReference(q);
    if (!ref) return false;
    if (ref.verse) {
      openPassage(ref.book, ref.chapter, ref.verse);
      return true;
    }
    // Chapter-only references should NOT navigate yet. Stage the picker at
    // that book/chapter so the user can choose a verse first.
    setPickBook(ref.book);
    setPickChapter(ref.chapter);
    setPickVerse(1);
    setOpen(true);
    return true;
  };

  // Clear the transient query whenever the authenticated session changes
  // (sign-out / sign-in), independent of remount.
  useEffect(() => { setQ(''); setOpen(false); }, [user?.id]);

  // Robust to bfcache restoration: if the browser restores the page from
  // back/forward cache, clear the prior session's transient query.
  useEffect(() => {
    const onShow = (e) => { if (e.persisted) { setQ(''); setOpen(false); } };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  return (
    <div
      className="relative w-full"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter') {
            const handled = submitTypedReference();
            if (handled) e.preventDefault();
          }
        }}
        placeholder="Search John 3:16, subject, or phrase…"
        aria-label="Search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className="w-full h-10 pl-9 pr-3 rounded-lg bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold"
      />
      {open && (
        <div className="absolute top-full mt-2 right-0 w-[440px] max-w-[90vw] max-h-[70vh] overflow-y-auto rounded-lg border border-hairline bg-surface shadow-[0_20px_60px_rgba(0,0,0,0.6)] z-50">
          <div className="p-3 border-b border-hairline">
            <div className="text-[11px] uppercase tracking-[0.14em] text-ink-muted mb-2">Go to passage</div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={pickBook}
                onChange={(e) => { setPickBook(e.target.value); setPickChapter(1); setPickVerse(1); }}
                aria-label="Book"
                className="h-9 min-w-0 rounded-md border border-hairline bg-canvas px-2 text-xs text-ink"
              >
                {BOOKS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
              </select>
              <select
                value={pickChapter}
                onChange={(e) => { setPickChapter(Number(e.target.value)); setPickVerse(1); }}
                aria-label="Chapter"
                className="h-9 rounded-md border border-hairline bg-canvas px-2 text-xs text-ink"
              >
                {Array.from({ length: selectedBook.chapters }, (_, i) => i + 1).map((c) => <option key={c} value={c}>Ch {c}</option>)}
              </select>
              <select
                value={pickVerse}
                onChange={(e) => setPickVerse(Number(e.target.value))}
                aria-label="Verse"
                className="h-9 rounded-md border border-hairline bg-canvas px-2 text-xs text-ink"
              >
                {Array.from({ length: verseCount }, (_, i) => i + 1).map((v) => <option key={v} value={v}>V {v}</option>)}
              </select>
            </div>
            <button
              type="button"
              onClick={() => openPassage(pickBook, pickChapter, pickVerse)}
              className="mt-2 w-full h-9 rounded-md bg-gold text-canvas text-xs font-semibold"
            >
              Go to {pickBook} {pickChapter}:{pickVerse}
            </button>
          </div>
          {q.trim() && <SearchResults query={q} onPick={() => { setOpen(false); setQ(''); }} />}
        </div>
      )}
    </div>
  );
}