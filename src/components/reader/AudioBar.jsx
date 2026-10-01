import React from 'react';
import { Play, Pause, Square, Volume2 } from 'lucide-react';

const RATES = [1, 1.25, 1.5];

// Compact Daily Reading audio control. Lives inside the Reader only when the
// open chapter belongs to today's assignment (or is the saved resume chapter).
// No separate audio page, no scrubber, no waveform — just Listen/Pause/Resume/Stop
// and an optional speed toggle. Shares the same ReadingPlan progress as manual reading.
export default function AudioBar({ supported, state, currentVerse, rate, onPlay, onPause, onResume, onStop, onRate }) {
  if (!supported) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
        <Volume2 className="w-4 h-4 shrink-0" />
        <span>Audio reading is not supported in this browser.</span>
      </div>
    );
  }
  const label =
    state === 'playing' ? `Playing${currentVerse ? ` · v${currentVerse}` : ''}`
    : state === 'paused' ? `Paused${currentVerse ? ` · v${currentVerse}` : ''}`
    : 'Listen';
  return (
    <div className="mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 flex-wrap">
      {state === 'idle' && (
        <button onClick={onPlay}
          className="h-8 px-3 rounded-md bg-gold text-canvas text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gold/90">
          <Play className="w-3.5 h-3.5" /> Listen
        </button>
      )}
      {state === 'playing' && (
        <button onClick={onPause}
          className="h-8 px-3 rounded-md border border-hairline text-xs inline-flex items-center gap-1.5 hover:bg-surface-hover">
          <Pause className="w-3.5 h-3.5" /> Pause
        </button>
      )}
      {state === 'paused' && (
        <button onClick={onResume}
          className="h-8 px-3 rounded-md bg-gold text-canvas text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gold/90">
          <Play className="w-3.5 h-3.5" /> Resume
        </button>
      )}
      {(state === 'playing' || state === 'paused') && (
        <button onClick={onStop}
          className="h-8 px-3 rounded-md border border-hairline text-xs text-ink-muted inline-flex items-center gap-1.5 hover:text-ember hover:border-ember/50">
          <Square className="w-3.5 h-3.5" /> Stop
        </button>
      )}
      <span className="text-xs text-ink-muted">{label}</span>
      <div className="ml-auto flex items-center gap-1">
        {RATES.map((r) => (
          <button key={r} onClick={() => onRate(r)}
            className={`h-7 px-2 rounded text-[11px] tabular-nums ${rate === r ? 'bg-gold-muted text-gold' : 'text-ink-muted hover:text-ink'}`}>
            {r}x
          </button>
        ))}
      </div>
    </div>
  );
}