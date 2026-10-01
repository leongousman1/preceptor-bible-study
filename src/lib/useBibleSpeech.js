import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal browser text-to-speech helper for Daily Reading.
//
// Verse-by-verse playback so the canonical resume anchor stays
// book + chapter + verse (no timestamps, no separate audio-progress model).
// All progress flows through the existing ReadingPlan via onVerseStart.
// Active speech is cancelled on unmount/navigation so the Reader never leaks
// audio and never mutates the Study Trail.

export function useBibleSpeech({ verses, onVerseStart, onChapterEnd }) {
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [state, setState] = useState('idle'); // idle | playing | paused
  const [currentVerse, setCurrentVerse] = useState(null);
  const [rate, setRateState] = useState(1);

  const versesRef = useRef([]);
  const onVerseStartRef = useRef(onVerseStart);
  const onChapterEndRef = useRef(onChapterEnd);
  const rateRef = useRef(1);
  const cancelledRef = useRef(false);

  useEffect(() => { versesRef.current = verses || []; }, [verses]);
  useEffect(() => { onVerseStartRef.current = onVerseStart; }, [onVerseStart]);
  useEffect(() => { onChapterEndRef.current = onChapterEnd; }, [onChapterEnd]);

  const speakIndex = useCallback((i) => {
    const list = versesRef.current;
    if (cancelledRef.current) return;
    if (!list.length || i >= list.length) {
      setState('idle');
      setCurrentVerse(null);
      onChapterEndRef.current && onChapterEndRef.current();
      return;
    }
    const v = list[i];
    setCurrentVerse(v.n);
    onVerseStartRef.current && onVerseStartRef.current(v.n);
    const u = new SpeechSynthesisUtterance(v.text);
    u.rate = rateRef.current;
    u.onend = () => { if (!cancelledRef.current) speakIndex(i + 1); };
    u.onerror = () => { if (!cancelledRef.current) speakIndex(i + 1); };
    window.speechSynthesis.speak(u);
  }, []);

  const play = useCallback((fromVerse) => {
    if (!supported) return;
    cancelledRef.current = false;
    window.speechSynthesis.cancel();
    const list = versesRef.current;
    let start = list.findIndex((v) => v.n === fromVerse);
    if (start < 0) start = 0;
    setState('playing');
    speakIndex(start);
  }, [supported, speakIndex]);

  const pause = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setState('paused');
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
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
  }, [supported, currentVerse, speakIndex]);

  const stop = useCallback(() => {
    if (!supported) return;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    setState('idle');
    setCurrentVerse(null);
  }, [supported]);

  const setRate = useCallback((r) => {
    rateRef.current = r;
    setRateState(r);
    if (state === 'playing' || state === 'paused') {
      const fromV = currentVerse ?? (versesRef.current[0] && versesRef.current[0].n);
      play(fromV);
    }
  }, [state, currentVerse, play]);

  // Cancel any active speech when the Reader unmounts.
  useEffect(() => () => {
    if (supported) { cancelledRef.current = true; window.speechSynthesis.cancel(); }
  }, [supported]);

  return { supported, state, currentVerse, rate, setRate, play, pause, resume, stop };
}