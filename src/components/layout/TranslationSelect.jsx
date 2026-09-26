import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const OPTIONS = [
  { value: 'kjv', label: 'KJV', available: true },
  { value: 'esv', label: 'ESV', available: false },
  { value: 'nasb', label: 'NASB', available: false },
  { value: 'orig', label: 'Greek / Hebrew', available: false },
];

export default function TranslationSelect({ className = '' }) {
  return (
    <Select value="kjv">
      <SelectTrigger aria-label="Translation" className={`h-10 w-[92px] bg-surface border-hairline text-ink text-sm font-semibold ${className}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="bg-surface border-hairline text-ink">
        {OPTIONS.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={!o.available} className="focus:bg-surface-hover focus:text-ink">
            {o.label}
            {!o.available && <span className="ml-2 text-xs text-ink-muted">Not licensed yet</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}