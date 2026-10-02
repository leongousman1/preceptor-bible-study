import React from 'react';
import { Play, Pause, Square, Volume2, LocateFixed } from 'lucide-react';

const RATES = [1, 1.25, 1.5];


export default function AudioBar({
  supported,
  keepAwakeSupported,
  state,
  currentVerse,
  chapterRef,
  rate,
  mode = 'speech',
  following = true,
  onFollow,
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

  const active = state === 'playing' || state === 'paused';

  const nextRate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];

  if (!active) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2">
        <button
          onClick={onPlay}
          className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold inline-flex items-center gap-2 hover:bg-gold/90"
        >
          <Play className="w-4 h-4" /> Listen
        </button>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-ink truncate">{chapterRef || 'Daily Reading'}</div>
          <div className="text-[11px] text-ink-muted">{mode === 'media' ? 'Public-domain KJV audio · $0 API' : 'Free device voice · no API usage'}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="hidden md:flex fixed z-50 left-3 right-3 bottom-[calc(5.4rem+env(safe-area-inset-bottom))] md:left-auto md:right-5 md:bottom-5 md:w-[26rem] h-14 rounded-2xl border border-hairline bg-surface/95 backdrop-blur shadow-[0_14px_45px_rgba(0,0,0,0.55)] px-2.5 flex items-center gap-2"
      role="region"
      aria-label="Daily Reading audio player"
    >
      <button
        onClick={state === 'playing' ? onPause : onResume}
        aria-label={state === 'playing' ? 'Pause audio' : 'Resume audio'}
        className="w-10 h-10 rounded-xl bg-gold text-canvas shrink-0 inline-flex items-center justify-center hover:bg-gold/90"
      >
        {state === 'playing' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
      </button>

      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-xs font-semibold text-ink truncate">
          {chapterRef || 'Daily Reading'}{currentVerse ? ` · v${currentVerse}` : ''}
        </div>
        <div className="text-[10px] text-ink-muted truncate">
          {state === 'playing' ? 'Reading' : 'Paused'}{keepAwakeSupported && state === 'playing' ? ' · screen awake' : ''}
        </div>
      </div>

      {!following && (
        <button
          onClick={onFollow}
          className="h-9 px-2 rounded-lg border border-gold/40 text-gold text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
          aria-label="Return to current verse"
        >
          <LocateFixed className="w-3.5 h-3.5" /> Follow
        </button>
      )}

      <button
        onClick={() => onRate(nextRate)}
        aria-label={`Playback speed ${rate}x. Tap for ${nextRate}x.`}
        className="w-9 h-9 rounded-lg text-[11px] font-semibold tabular-nums text-ink-muted hover:text-ink hover:bg-surface-hover shrink-0"
      >
        {rate}x
      </button>

      <button
        onClick={onStop}
        aria-label="Stop audio"
        className="w-9 h-9 rounded-lg text-ink-muted hover:text-ember hover:bg-surface-hover shrink-0 inline-flex items-center justify-center"
      >
        <Square className="w-4 h-4" />
      </button>

    </div>
  );
}
