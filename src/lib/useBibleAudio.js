import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useBibleSpeech } from '@/lib/useBibleSpeech';

function decodeBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function findCue(cues, verse) {
  if (!cues?.length) return 0;
  const exact = cues.find((cue) => cue.verse === verse);
  return exact?.start || 0;
}

function verseAtTime(cues, time) {
  if (!cues?.length) return null;
  let verse = cues[0].verse;
  for (const cue of cues) {
    if (cue.start > time + 0.08) break;
    verse = cue.verse;
  }
  return verse;
}

// Preferred Daily Reading audio path: generated chapter audio played through a
// real HTMLMediaElement. On iOS/Safari this is substantially more resilient to
// screen locking/backgrounding than speechSynthesis and can surface native
// media controls. Browser speech remains the fail-safe if generation is not
// configured or the media request fails.
export function useBibleAudio({ verses, chapterRef, onVerseStart, onChapterEnd }) {
  const speech = useBibleSpeech({ verses, onVerseStart, onChapterEnd });
  const mediaSupported = typeof window !== 'undefined' && typeof window.Audio !== 'undefined';
  const mediaSessionSupported = typeof navigator !== 'undefined' && 'mediaSession' in navigator;

  const [mode, setMode] = useState('media'); // media | speech
  const [mediaState, setMediaState] = useState('idle'); // idle | loading | playing | paused
  const [mediaVerse, setMediaVerse] = useState(null);
  const [rate, setRateState] = useState(1);
  const [backgroundReady, setBackgroundReady] = useState(false);

  const audioRef = useRef(null);
  const preparedRef = useRef(null);
  const objectUrlRef = useRef(null);
  const rateRef = useRef(1);
  const callbacksRef = useRef({ onVerseStart, onChapterEnd });
  const lastVerseRef = useRef(null);
  const generationIdRef = useRef(0);

  useEffect(() => {
    callbacksRef.current = { onVerseStart, onChapterEnd };
  }, [onVerseStart, onChapterEnd]);

  const cleanupMedia = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    audioRef.current = null;
    preparedRef.current = null;
    setBackgroundReady(false);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    generationIdRef.current += 1;
    cleanupMedia();
    setMediaState('idle');
    setMediaVerse(null);
    setMode('media');
    lastVerseRef.current = null;
  }, [chapterRef, cleanupMedia]);

  const setupMediaSession = useCallback((audio) => {
    if (!mediaSessionSupported) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: chapterRef || 'Daily Reading',
        artist: 'Bible Preceptor',
        album: 'Daily Reading',
      });
      navigator.mediaSession.setActionHandler('play', () => audio.play());
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('stop', () => {
        audio.pause();
        audio.currentTime = 0;
        setMediaState('idle');
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 15));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        audio.currentTime = Math.min(audio.duration || Infinity, audio.currentTime + (details.seekOffset || 15));
      });
    } catch {
      // Media Session support is partial across Safari versions. Playback does
      // not depend on these optional lock-screen metadata/action handlers.
    }
  }, [chapterRef, mediaSessionSupported]);

  const prepare = useCallback(async () => {
    if (preparedRef.current?.chapterRef === chapterRef) return preparedRef.current;
    const requestId = ++generationIdRef.current;
    const response = await base44.functions.invoke('generateChapterAudio', {
      chapter_ref: chapterRef,
      verses,
    });
    const payload = (response && (response.data || response)) || {};
    if (!payload.ok || !payload.audio_base64) throw new Error(payload.error || 'audio_generation_failed');
    if (requestId !== generationIdRef.current) throw new Error('stale_audio_generation');

    const bytes = decodeBase64(payload.audio_base64);
    const blob = new Blob([bytes], { type: payload.mime_type || 'audio/wav' });
    const url = URL.createObjectURL(blob);
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = url;

    const prepared = {
      chapterRef,
      url,
      cues: Array.isArray(payload.cues) ? payload.cues : [],
      aiGenerated: payload.ai_generated === true,
    };
    preparedRef.current = prepared;
    setBackgroundReady(true);
    return prepared;
  }, [chapterRef, verses]);

  const ensureAudio = useCallback((prepared) => {
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio();
      audio.preload = 'auto';
      audio.playsInline = true;
      audioRef.current = audio;
    }
    if (audio.src !== prepared.url) audio.src = prepared.url;
    audio.playbackRate = rateRef.current;
    setupMediaSession(audio);

    audio.ontimeupdate = () => {
      const cueVerse = verseAtTime(prepared.cues, audio.currentTime);
      if (cueVerse && cueVerse !== lastVerseRef.current) {
        lastVerseRef.current = cueVerse;
        setMediaVerse(cueVerse);
        callbacksRef.current.onVerseStart?.(cueVerse);
      }
      if (mediaSessionSupported && Number.isFinite(audio.duration) && audio.duration > 0) {
        try {
          navigator.mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate,
            position: Math.min(audio.currentTime, audio.duration),
          });
        } catch { /* optional API */ }
      }
    };
    audio.onplay = () => {
      setMediaState('playing');
      if (mediaSessionSupported) navigator.mediaSession.playbackState = 'playing';
    };
    audio.onpause = () => {
      if (!audio.ended && audio.currentTime > 0) setMediaState('paused');
      if (mediaSessionSupported) navigator.mediaSession.playbackState = 'paused';
    };
    audio.onended = () => {
      setMediaState('idle');
      setMediaVerse(null);
      lastVerseRef.current = null;
      if (mediaSessionSupported) navigator.mediaSession.playbackState = 'none';
      callbacksRef.current.onChapterEnd?.();
    };
    return audio;
  }, [mediaSessionSupported, setupMediaSession]);

  const play = useCallback(async (fromVerse) => {
    if (!mediaSupported) {
      setMode('speech');
      speech.play(fromVerse);
      return;
    }
    setMode('media');
    setMediaState('loading');
    try {
      const prepared = await prepare();
      const audio = ensureAudio(prepared);
      const start = findCue(prepared.cues, fromVerse);
      audio.currentTime = Math.max(0, start);
      audio.playbackRate = rateRef.current;
      lastVerseRef.current = null;
      await audio.play();
    } catch (error) {
      console.warn('[DailyReadingAudio] media audio unavailable; using browser speech', error);
      setMediaState('idle');
      setBackgroundReady(false);
      setMode('speech');
      speech.play(fromVerse);
    }
  }, [mediaSupported, speech, prepare, ensureAudio]);

  const pause = useCallback(() => {
    if (mode === 'speech') return speech.pause();
    audioRef.current?.pause();
  }, [mode, speech]);

  const resume = useCallback(async () => {
    if (mode === 'speech') return speech.resume();
    const audio = audioRef.current;
    if (!audio) return;
    try { await audio.play(); } catch { /* user can tap Resume again */ }
  }, [mode, speech]);

  const stop = useCallback(() => {
    if (mode === 'speech') return speech.stop();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setMediaState('idle');
    setMediaVerse(null);
    lastVerseRef.current = null;
    if (mediaSessionSupported) {
      try { navigator.mediaSession.playbackState = 'none'; } catch { /* optional API */ }
    }
  }, [mode, speech, mediaSessionSupported]);

  const setRate = useCallback((nextRate) => {
    rateRef.current = nextRate;
    setRateState(nextRate);
    if (mode === 'speech') {
      speech.setRate(nextRate);
      return;
    }
    if (audioRef.current) audioRef.current.playbackRate = nextRate;
  }, [mode, speech]);

  useEffect(() => () => {
    generationIdRef.current += 1;
    cleanupMedia();
    if (mediaSessionSupported) {
      try {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('stop', null);
        navigator.mediaSession.setActionHandler('seekbackward', null);
        navigator.mediaSession.setActionHandler('seekforward', null);
        navigator.mediaSession.playbackState = 'none';
      } catch { /* optional API */ }
    }
  }, [cleanupMedia, mediaSessionSupported]);

  const state = mode === 'speech' ? speech.state : mediaState;
  const currentVerse = mode === 'speech' ? speech.currentVerse : mediaVerse;
  const effectiveRate = mode === 'speech' ? speech.rate : rate;
  const supported = mediaSupported || speech.supported;
  const keepAwakeSupported = mode === 'speech' ? speech.keepAwakeSupported : false;

  return useMemo(() => ({
    supported,
    state,
    currentVerse,
    rate: effectiveRate,
    setRate,
    play,
    pause,
    resume,
    stop,
    keepAwakeSupported,
    backgroundReady: mode === 'media' && backgroundReady,
    mediaSessionSupported,
    mode,
  }), [supported, state, currentVerse, effectiveRate, setRate, play, pause, resume, stop, keepAwakeSupported, mode, backgroundReady, mediaSessionSupported]);
}
