import React from 'react';

export function ResultRow({ title, meta, onClick }) {
  return (
    <button onClick={onClick} className="w-full text-left px-4 py-2.5 min-h-11 hover:bg-surface-hover">
      <div className="text-sm font-semibold text-ink">{title}</div>
      {meta && <div className="text-xs text-ink-muted line-clamp-1 mt-0.5">{meta}</div>}
    </button>
  );
}

export default function ResultGroup({ label, children }) {
  return (
    <div className="py-1">
      <div className="px-4 pt-2 pb-1 text-[12px] uppercase tracking-[0.16em] text-gold">{label}</div>
      {children}
    </div>
  );
}