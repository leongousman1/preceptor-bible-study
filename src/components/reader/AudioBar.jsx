import React from 'react';
import { Loader2, Play, Pause, Square, Volume2 } from 'lucide-react';

const RATES = [1, 1.25, 1.5];

// Daily Reading audio control. Idle stays inline; loading/playing/paused becomes
// a persistent mini-player above mobile navigation so controls remain reachable
// while Scripture follows the narration underneath.
export default function AudioBar({
  supported,
  keepAwakeSupported,
  backgroundReady,
  mediaSessionSupported,
  mode,
  state,
  currentVerse,
  chapterRef,
  rate,
  onPlay,
  onPause,
  onResume,
  onStop,
  onRate,
}) {
  if (!supported) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
        <Volume2 className="w-4 h-4 shrink-0" />
        <span>Audio reading is not supported in this browser.</span>
      </div>
    );
  }

  const active = state === 'loading' || state === 'playing' || state === 'paused';
  const status =
    state === 'loading' ? 'Preparing background audio…'
    : state === 'playing' ? `Playing${currentVerse ? ` · v${currentVerse}` : ''}`
    : state === 'paused' ? `Paused${currentVerse ? ` · v${currentVerse}` : ''}`
    : 'Listen';

  const capability = mode === 'media' && backgroundReady
    ? mediaSessionSupported ? ' · lock-screen controls ready' : ' · background audio ready'
    : mode === 'speech' && active && keepAwakeSupported ? ' · screen kept awake'
    : mode === 'speech' && active ? ' · browser voice' : '';

  const shellClass = active
    ? 'fixed z-50 left-3 right-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:left-auto md:right-5 md:bottom-5 md:w-[min(34rem,calc(100vw-6rem))] flex items-center gap-2 rounded-2xl border border-hairline bg-surface/95 backdrop-blur px-3 py-2.5 flex-wrap shadow-[0_14px_45px_rgba(0,0,0,0.55)]'
    : 'mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 flex-wrap';

  return (
    <div className={shellClass} role={active ? 'region' : undefined} aria-label={active ? 'Daily Reading audio player' : undefined}>
      {state === 'idle' && (
        <button onClick={onPlay}
          className="h-9 px-3 rounded-md bg-gold text-canvas text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gold/90">
          <Play className="w-3.5 h-3.5" /> Listen
        </button>
      )}
      {state === 'loading' && (
        <button disabled aria-label="Preparing audio"
          className="h-10 px-3 rounded-lg bg-gold/70 text-canvas text-xs font-semibold inline-flex items-center gap-1.5 cursor-wait">
          <Loader2 className="w-4 h-4 animate-spin" /> Preparing
        </button>
      )}
      {state === 'playing' && (
        <button onClick={onPause} aria-label="Pause audio"
          className="h-10 px-3 rounded-lg bg-gold text-canvas text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gold/90">
          <Pause className="w-4 h-4" /> Pause
        </button>
      )}
      {state === 'paused' && (
        <button onClick={onResume} aria-label="Resume audio"
          className="h-10 px-3 rounded-lg bg-gold text-canvas text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gold/90">
          <Play className="w-4 h-4" /> Resume
        </button>
      )}
      {(state === 'playing' || state === 'paused') && (
        <button onClick={onStop} aria-label="Stop audio"
          className="h-10 px-3 rounded-lg border border-hairline text-xs text-ink-muted inline-flex items-center gap-1.5 hover:text-ember hover:border-ember/50">
          <Square className="w-4 h-4" /> Stop
        </button>
      )}

      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-ink truncate">{chapterRef || 'Daily Reading'}</div>
        <div className="text-[11px] text-ink-muted truncate">{status}{capability}</div>
        {mode === 'media' && backgroundReady && (
          <div className="text-[10px] text-ink-muted/80 truncate">AI-generated narration</div>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0" aria-label="Playback speed">
        {RATES.map((r) => (
          <button key={r} onClick={() => onRate(r)} aria-pressed={rate === r} disabled={state === 'loading'}
            className={`h-8 px-2 rounded text-[11px] tabular-nums ${rate === r ? 'bg-gold-muted text-gold' : 'text-ink-muted hover:text-ink'} disabled:opacity-50`}>
            {r}x
          </button>
        ))}
      </div>
    </div>
  );
}
