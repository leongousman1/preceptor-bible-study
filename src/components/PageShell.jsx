import React from 'react';

export default function PageShell({ eyebrow, title, intro, children }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-5 md:px-10 py-10 pb-24">
        <div className="text-[12px] uppercase tracking-[0.2em] text-ink-muted">{eyebrow}</div>
        <h1 className="font-display text-[28px] md:text-[32px] text-ink mt-1">{title}</h1>
        {intro && <p className="text-ink-muted mt-2 max-w-2xl">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}