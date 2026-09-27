import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BOOKS } from '@/lib/bible';
import { useStudy } from '@/lib/StudyContext';

export default function BookChapterGrid({ onDone }) {
  const [book, setBook] = useState(null);
  const { actions } = useStudy();
  const navigate = useNavigate();

  if (book) {
    return (
      <div>
        <button onClick={() => setBook(null)} className="h-10 flex items-center gap-2 text-sm text-ink-muted hover:text-ink mb-2">
          <ArrowLeft className="w-4 h-4" /> All books
        </button>
        <h3 className="font-display text-xl text-gold mb-3">{book.name}</h3>
        <div className="grid grid-cols-6 gap-2">
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => (
            <button
              key={c}
              onClick={() => { actions.goToChapter(book.name, c); navigate('/'); onDone(); }}
              className="h-11 rounded-lg bg-canvas border border-hairline hover:border-gold hover:text-gold text-sm tabular-nums"
            >
              {c}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      {['OT', 'AP', 'NT'].map((t) => (
        <div key={t}>
          <div className="text-[12px] uppercase tracking-[0.18em] text-ink-muted mb-2">{t === 'OT' ? 'Old Testament' : t === 'NT' ? 'New Testament' : 'Apocrypha'}</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
            {BOOKS.filter((b) => b.testament === t).map((b) => (
              <button key={b.name} onClick={() => setBook(b)} className="h-10 px-2 rounded-lg text-left text-sm hover:bg-surface-hover hover:text-gold truncate">
                {b.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}