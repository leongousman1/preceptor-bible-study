import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import SearchResults from '@/components/search/SearchResults';

export default function SearchBox() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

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
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        placeholder="Search verse, subject, or phrase…"
        aria-label="Search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className="w-full h-10 pl-9 pr-3 rounded-lg bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold"
      />
      {open && q.trim() && (
        <div className="absolute top-full mt-2 right-0 w-[440px] max-w-[90vw] max-h-[70vh] overflow-y-auto rounded-lg border border-hairline bg-surface shadow-[0_20px_60px_rgba(0,0,0,0.6)] z-50">
          <SearchResults query={q} onPick={() => { setOpen(false); setQ(''); }} />
        </div>
      )}
    </div>
  );
}