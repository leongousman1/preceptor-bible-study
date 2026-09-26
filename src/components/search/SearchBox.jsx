import React, { useState } from 'react';
import { Search } from 'lucide-react';
import SearchResults from '@/components/search/SearchResults';

export default function SearchBox() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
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