import React from 'react';
import { Eyebrow, PageHeading } from '@/components/ui/study';

export default function PageShell({ eyebrow = '', title = '', intro = '', children }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-5 md:px-10 py-10 pb-24">
        <Eyebrow>{eyebrow}</Eyebrow>
        <PageHeading>{title}</PageHeading>
        {intro && <p className="text-ink-muted mt-2 max-w-2xl">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}