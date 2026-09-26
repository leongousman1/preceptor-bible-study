import React from 'react';

export default function EmptyHint({ icon: Icon, title, children }) {
  return (
    <div className="rounded-lg border border-dashed border-hairline p-6 text-center">
      {Icon && <Icon className="w-6 h-6 text-gold mx-auto mb-2" />}
      <div className="text-ink font-semibold">{title}</div>
      {children && <div className="text-sm text-ink-muted mt-1">{children}</div>}
    </div>
  );
}