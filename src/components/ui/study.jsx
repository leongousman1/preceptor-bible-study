import React from 'react';
import { cn } from '@/lib/utils';

// Reusable class strings (for Link / custom elements that can't use the components)
export const btnGold = 'h-11 px-4 rounded-lg bg-gold text-canvas font-semibold inline-flex items-center justify-center gap-2 hover:bg-gold/90 disabled:opacity-40 disabled:pointer-events-none transition-colors';
export const btnOutline = 'h-11 px-4 rounded-lg border border-hairline text-ink hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none transition-colors';
export const tabClass = 'h-9 text-[12px] uppercase tracking-[0.12em] text-ink-muted data-[state=active]:bg-gold-muted data-[state=active]:text-gold data-[state=active]:shadow-none';

// Page-level eyebrow (top label) — tracking [0.2em]
export function Eyebrow({ children, className = '' }) {
  return <div className={cn('text-[12px] uppercase tracking-[0.2em] text-ink-muted', className)}>{children}</div>;
}

// Section label (inside cards/panels) — tracking [0.16em]
export function SectionLabel({ children, className = '' }) {
  return <div className={cn('text-[12px] uppercase tracking-[0.16em] text-ink-muted', className)}>{children}</div>;
}

// Page heading — serif display
export function PageHeading({ children, className = '' }) {
  return <h1 className={cn('font-display text-[28px] md:text-[32px] text-ink mt-1', className)}>{children}</h1>;
}

// Surface card
/** @param {React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }} props */
export function Card({ as: As = 'div', className = '', children, ...props }) {
  return <As className={cn('rounded-lg border border-hairline bg-surface', className)} {...props}>{children}</As>;
}

// Primary gold button
export function GoldButton({ className = '', children, ...props }) {
  return <button className={cn(btnGold, className)} {...props}>{children}</button>;
}

// Outline / secondary button
export function OutlineButton({ className = '', children, ...props }) {
  return <button className={cn(btnOutline, className)} {...props}>{children}</button>;
}

// Provenance / status chip
export function Chip({ tone = 'curated', className = '', children }) {
  const tones = {
    curated: 'bg-gold-muted text-gold',
    personal: 'border border-ember/50 text-ember',
    muted: 'border border-hairline text-ink-muted',
  };
  return (
    <span className={cn('text-[12px] uppercase tracking-wider px-2 py-1 rounded-md inline-flex items-center gap-1', tones[tone], className)}>
      {children}
    </span>
  );
}