import React from "react";

export default function AuthLayout({ icon: Icon, title, subtitle = '', footer = null, children = null }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gold-muted border border-gold/30 mb-4">
            <Icon className="w-7 h-7 text-gold" aria-hidden="true" />
          </div>
          <h1 className="font-display text-[28px] md:text-[32px] text-ink">{title}</h1>
          {subtitle && <p className="text-ink-muted mt-2">{subtitle}</p>}
        </div>
        <div className="bg-surface rounded-lg border border-hairline p-8">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-ink-muted mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}