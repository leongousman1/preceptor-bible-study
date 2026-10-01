import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Library, Compass, X } from 'lucide-react';

// Lightweight first-use orientation only — not a mandatory wizard.
// Shown once per user (localStorage flag set on close). Returning users
// still reach all three areas through normal navigation (IconRail / TopBar).
export default function OnboardingChooser({ onClose }) {
  const navigate = useNavigate();
  const choose = (path) => { onClose(); if (path !== window.location.pathname) navigate(path); };
  const doors = [
    { icon: BookOpen, label: 'Read Scripture', desc: 'Open the Bible Reader.', path: '/' },
    { icon: Library, label: 'Study a Subject', desc: 'Browse curated subjects and chains.', path: '/library' },
    { icon: Compass, label: 'Investigate a Big Question', desc: 'Open the Big Questions map.', path: '/worldview' },
  ];
  return (
    <div className="fixed inset-0 z-50 bg-canvas/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl border border-hairline bg-surface shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4">
          <h2 className="font-display text-xl text-ink">How do you want to begin?</h2>
          <button onClick={onClose} aria-label="Dismiss" className="text-ink-muted hover:text-ink"><X className="w-5 h-5" /></button>
        </div>
        <p className="px-5 text-sm text-ink-muted">A quick orientation — you can reach all three anytime from the side rail.</p>
        <div className="p-5 grid gap-3">
          {doors.map((d) => (
            <button key={d.path} onClick={() => choose(d.path)}
              className="flex items-start gap-3 p-4 rounded-lg border border-hairline hover:border-gold/50 hover:bg-surface-hover text-left transition-colors">
              <d.icon className="w-5 h-5 text-gold shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-display text-ink">{d.label}</div>
                <div className="text-sm text-ink-muted">{d.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}