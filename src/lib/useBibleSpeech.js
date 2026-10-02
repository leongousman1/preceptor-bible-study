import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal browser text-to-speech helper for Daily Reading.
//
// Verse-by-verse playback so the canonical resume anchor stays
// book + chapter + verse (no timestamps, no separate audio-progress model).
// All progress flows through the existing ReadingPlan via onVerseStart.
// While speech is actively playing, request a Screen Wake Lock when available
// so mobile devices do not auto-sleep and interrupt browser speech playback.

export function useBibleSpeech({ verses, onVerseStart, onChapterEnd }) {
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';
  const keepAwakeSupported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator;

  const [state, setState] = useState('idle'); // idle | playing | paused
  const [currentVerse, setCurrentVerse] = useState(null);
  const [rate, setRateState] = useState(1);

  const versesRef = useRef(verses || []);
  // Keep the fallback speech source synchronized immediately with the current
  // rendered chapter. This avoids a one-render lag after fast chapter changes.
  versesRef.current = verses || [];
  const onVerseStartRef = useRef(onVerseStart);
  const onChapterEndRef = useRef(onChapterEnd);
  const rateRef = useRef(1);
  const cancelledRef = useRef(false);
  const stateRef = useRef('idle');
  const wakeLockRef = useRef(null);
  const preferredVoiceRef = useRef(null);

  const choosePreferredVoice = useCallback(() => {
    if (!supported || typeof window === 'undefined') return null;
    const voices = window.speechSynthesis.getVoices?.() || [];
    if (!voices.length) return null;

    const maleName = /(male|alex|daniel|aaron|arthur|fred|ralph|david|mark|george|james|oliver|thomas|gordon|reed)/i;
    const femaleName = /(female|samantha|karen|moira|tessa|victoria|fiona|susan|zira|ava|allison|serena)/i;
    const premiumHint = /(premium|enhanced|natural|neural)/i;

    const ranked = voices
      .filter((v) => /^en(-|_)/i.test(v.lang || 'en'))
      .map((v) => {
        let score = 0;
        if (maleName.test(v.name || '')) score += 100;
        if (femaleName.test(v.name || '')) score -= 100;
        if (premiumHint.test(v.name || '')) score += 25;
        if (v.localService) score += 10;
        if (/en-US/i.test(v.lang || '')) score += 5;
        return { voice: v, score };
      })
      .sort((a, b) => b.score - a.score);

    return ranked[0]?.score > 0 ? ranked[0].voice : null;
  }, [supported]);

  useEffect(() => {
    if (!supported || typeof window === 'undefined') return undefined;
    const refreshVoice = () => {
      preferredVoiceRef.current = choosePreferredVoice();
    };
    refreshVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoice);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoice);
  }, [supported, choosePreferredVoice]);

  useEffect(() => { onVerseStartRef.current = onVerseStart; }, [onVerseStart]);
  useEffect(() => { onChapterEndRef.current = onChapterEnd; }, [onChapterEnd]);
  useEffect(() => { stateRef.current = state; }, [state]);

  const releaseWakeLock = useCallback(async () => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (!lock) return;
    try { await lock.release(); } catch { /* best-effort browser capability */ }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!keepAwakeSupported || typeof document === 'undefined') return;
    if (document.visibilityState !== 'visible' || wakeLockRef.current) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      wakeLockRef.current = lock;
      lock.addEventListener('release', () => {
        if (wakeLockRef.current === lock) wakeLockRef.current = null;
      });
    } catch {
      // Wake Lock can be denied by the browser or OS. Audio still works while
      // the page remains active; resume logic below recovers a lost TTS queue.
    }
  }, [keepAwakeSupported]);


  // Wake locks are automatically released when a document becomes hidden.
  // Re-acquire when the user returns while playback is still active.

  useEffect(() => {
    if (!keepAwakeSupported || typeof document === 'undefined') return undefined;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && stateRef.current === 'playing') {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [keepAwakeSupported, requestWakeLock]);

  const speakIndex = useCallback((i) => {
    const list = versesRef.current;
    if (cancelledRef.current) return;
    if (!list.length || i >= list.length) {
      setState('idle');
      setCurrentVerse(null);
      releaseWakeLock();
      onChapterEndRef.current && onChapterEndRef.current();
      return;
    }
    const v = list[i];
    setCurrentVerse(v.n);
    onVerseStartRef.current && onVerseStartRef.current(v.n);
    const u = new SpeechSynthesisUtterance(v.text);
    const preferredVoice = preferredVoiceRef.current || choosePreferredVoice();
    if (preferredVoice) {
      preferredVoiceRef.current = preferredVoice;
      u.voice = preferredVoice;
      u.lang = preferredVoice.lang || 'en-US';
    }
    u.rate = rateRef.current;
    u.onend = () => { if (!cancelledRef.current) speakIndex(i + 1); };
    u.onerror = () => { if (!cancelledRef.current) speakIndex(i + 1); };
    window.speechSynthesis.speak(u);
  }, [releaseWakeLock, choosePreferredVoice]);

  const play = useCallback((fromVerse) => {
    if (!supported) return;
    cancelledRef.current = false;
    window.speechSynthesis.cancel();
    const list = versesRef.current;
    let start = list.findIndex((v) => v.n === fromVerse);
    if (start < 0) start = 0;
    setState('playing');
    requestWakeLock();
    speakIndex(start);
  }, [supported, requestWakeLock, speakIndex]);

  const pause = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setState('paused');
    releaseWakeLock();
  }, [supported, releaseWakeLock]);

  const resume = useCallback(() => {
    if (!supported) return;
    requestWakeLock();

    // If the utterance queue was lost (reload / long idle), restart from the
    // persisted verse instead of resuming a dead queue.

    if (!window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      const fromV = currentVerse ?? (versesRef.current[0] && versesRef.current[0].n);
      cancelledRef.current = false;
      setState('playing');
      const idx = versesRef.current.findIndex((v) => v.n === fromV);
      speakIndex(idx < 0 ? 0 : idx);
      return;
    }
    window.speechSynthesis.resume();
    setState('playing');
  }, [supported, currentVerse, requestWakeLock, speakIndex]);

  const stop = useCallback(() => {
    if (!supported) return;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    setState('idle');
    setCurrentVerse(null);
    releaseWakeLock();
  }, [supported, releaseWakeLock]);

  const setRate = useCallback((r) => {
    rateRef.current = r;
    setRateState(r);
    if (state === 'playing' || state === 'paused') {
      const fromV = currentVerse ?? (versesRef.current[0] && versesRef.current[0].n);
      play(fromV);
    }
  }, [state, currentVerse, play]);


  // Cancel active browser speech and release the wake lock when the Reader unmounts.

  useEffect(() => () => {
    if (supported) {
      cancelledRef.current = true;
      window.speechSynthesis.cancel();
    }
    releaseWakeLock();
  }, [supported, releaseWakeLock]);

  return { supported, keepAwakeSupported, state, currentVerse, rate, setRate, play, pause, resume, stop };
}
