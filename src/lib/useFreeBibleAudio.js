import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBibleSpeech } from '@/lib/useBibleSpeech';

const PUBLIC_DOMAIN_KJV_BASE = 'https://publicdomainaudiobibles.com/content/mp3/KJV/';

// Public-domain KJV chapter audio. This intentionally covers the 66-book canon
// only. Apocrypha remains on the existing device-voice fallback until a
// compatible public-domain human-audio source is approved.
const KJV_AUDIO_BOOK_CODE = {
  Genesis: 'GEN', Exodus: 'EXO', Leviticus: 'LEV', Numbers: 'NUM', Deuteronomy: 'DEU',
  Joshua: 'JOS', Judges: 'JDG', Ruth: 'RUT', '1 Samuel': '1SA', '2 Samuel': '2SA',
  '1 Kings': '1KI', '2 Kings': '2KI', '1 Chronicles': '1CH', '2 Chronicles': '2CH',
  Ezra: 'EZR', Nehemiah: 'NEH', Esther: 'EST', Job: 'JOB', Psalms: 'PSA',
  Proverbs: 'PRO', Ecclesiastes: 'ECC', 'Song of Solomon': 'SNG', Isaiah: 'ISA',
  Jeremiah: 'JER', Lamentations: 'LAM', Ezekiel: 'EZK', Daniel: 'DAN', Hosea: 'HOS',
  Joel: 'JOL', Amos: 'AMO', Obadiah: 'OBA', Jonah: 'JON', Micah: 'MIC', Nahum: 'NAH',
  Habakkuk: 'HAB', Zephaniah: 'ZEP', Haggai: 'HAG', Zechariah: 'ZEC', Malachi: 'MAL',
  Matthew: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Romans: 'ROM',
  '1 Corinthians': '1CO', '2 Corinthians': '2CO', Galatians: 'GAL', Ephesians: 'EPH',
  Philippians: 'PHP', Colossians: 'COL', '1 Thessalonians': '1TH', '2 Thessalonians': '2TH',
  '1 Timothy': '1TI', '2 Timothy': '2TI', Titus: 'TIT', Philemon: 'PHM', Hebrews: 'HEB',
  James: 'JAS', '1 Peter': '1PE', '2 Peter': '2PE', '1 John': '1JN', '2 John': '2JN',
  '3 John': '3JN', Jude: 'JUD', Revelation: 'REV',
};

function mediaUrlFor(book, chapter) {
  const code = KJV_AUDIO_BOOK_CODE[book];
  const chapterNumber = Number(chapter);
  if (!code || !Number.isInteger(chapterNumber) || chapterNumber < 1) return null;
  return `${PUBLIC_DOMAIN_KJV_BASE}${code}${String(chapterNumber).padStart(2, '0')}.mp3`;
}

function buildApproximateCues(verses, duration) {
  if (!verses?.length || !Number.isFinite(duration) || duration <= 0) return [];

  // Human narration timing tracks spoken words and pauses more closely than
  // raw character count. Weight words plus punctuation pauses so verse-start
  // estimates stay closer to the actual KJV chapter recording.
  const weights = verses.map((v) => {
    const text = (v.text || '').trim();
    const words = text ? text.split(/\s+/).length : 1;
    const commas = (text.match(/[,;:]/g) || []).length;
    const stops = (text.match(/[.!?]/g) || []).length;
    return Math.max(1, words + commas * 0.35 + stops * 0.7);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let elapsed = 0;
  return verses.map((v, i) => {
    const cue = { verse: v.n, start: elapsed };
    elapsed += duration * (weights[i] / total);
    return cue;
  });
}

function cueForVerse(cues, verse) {
  return cues.find((c) => c.verse === verse)?.start || 0;
}

function verseAtTime(cues, time) {
  if (!cues.length) return null;
  let current = cues[0].verse;
  for (const cue of cues) {
    if (cue.start > time + 0.1) break;
    current = cue.verse;
  }
  return current;
}

export function useFreeBibleAudio({ book, chapter, verses, chapterRef, onVerseStart, onChapterEnd }) {
  const speech = useBibleSpeech({ verses, onVerseStart, onChapterEnd });
  const sourceUrl = mediaUrlFor(book, chapter);
  const mediaSessionSupported = typeof navigator !== 'undefined' && 'mediaSession' in navigator;

  const [mode, setMode] = useState(sourceUrl ? 'media' : 'speech');
  const [state, setState] = useState('idle');
  const [currentVerse, setCurrentVerse] = useState(null);
  const [rate, setRateState] = useState(1);
  const [mediaReady, setMediaReady] = useState(false);

  const audioRef = useRef(null);
  const cuesRef = useRef([]);
  const callbacksRef = useRef({ onVerseStart, onChapterEnd });
  const rateRef = useRef(1);
  const lastVerseRef = useRef(null);

  useEffect(() => {
    callbacksRef.current = { onVerseStart, onChapterEnd };
  }, [onVerseStart, onChapterEnd]);

  const clearMediaSession = useCallback(() => {
    if (!mediaSessionSupported) return;
    try {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('stop', null);
      navigator.mediaSession.setActionHandler('seekbackward', null);
      navigator.mediaSession.setActionHandler('seekforward', null);
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.metadata = null;
    } catch { /* optional browser API */ }
  }, [mediaSessionSupported]);

  const destroyMedia = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    audioRef.current = null;
    cuesRef.current = [];
    lastVerseRef.current = null;
    setMediaReady(false);
    clearMediaSession();
  }, [clearMediaSession]);

  useEffect(() => {
    destroyMedia();
    setMode(sourceUrl ? 'media' : 'speech');
    setState('idle');
    setCurrentVerse(null);
  }, [sourceUrl, destroyMedia]);

  const setupMediaSession = useCallback((audio) => {
    if (!mediaSessionSupported) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: chapterRef || 'Daily Reading',
        artist: 'Bible Preceptor',
        album: 'KJV Public Domain Audio',
      });
      navigator.mediaSession.setActionHandler('play', () => audio.play());
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('stop', () => {
        audio.pause();
        audio.currentTime = 0;
        setState('idle');
      });
      navigator.mediaSession.setActionHandler('seekbackward', (d) => {
        audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 15));
      });
      navigator.mediaSession.setActionHandler('seekforward', (d) => {
        audio.currentTime = Math.min(audio.duration || Infinity, audio.currentTime + (d.seekOffset || 15));
      });
    } catch { /* optional browser API */ }
  }, [chapterRef, mediaSessionSupported]);

  const ensureMedia = useCallback(() => {
    if (!sourceUrl) return null;
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio(sourceUrl);
      audio.preload = 'metadata';
      audio.playsInline = true;
      audio.playbackRate = rateRef.current;
      audioRef.current = audio;

      audio.onloadedmetadata = () => {
        cuesRef.current = buildApproximateCues(verses, audio.duration);
        setMediaReady(true);
      };
      audio.ontimeupdate = () => {
        const v = verseAtTime(cuesRef.current, audio.currentTime);
        if (v && v !== lastVerseRef.current) {
          lastVerseRef.current = v;
          setCurrentVerse(v);
          callbacksRef.current.onVerseStart?.(v);
        }
        if (mediaSessionSupported && Number.isFinite(audio.duration) && audio.duration > 0) {
          try {
            navigator.mediaSession.setPositionState({
              duration: audio.duration,
              playbackRate: audio.playbackRate,
              position: Math.min(audio.currentTime, audio.duration),
            });
          } catch { /* optional browser API */ }
        }
      };
      audio.onplay = () => {
        setState('playing');
        if (mediaSessionSupported) navigator.mediaSession.playbackState = 'playing';
      };
      audio.onpause = () => {
        if (!audio.ended && audio.currentTime > 0) setState('paused');
        if (mediaSessionSupported) navigator.mediaSession.playbackState = 'paused';
      };
      audio.onended = () => {
        setState('idle');
        setCurrentVerse(null);
        lastVerseRef.current = null;
        if (mediaSessionSupported) navigator.mediaSession.playbackState = 'none';
        callbacksRef.current.onChapterEnd?.();
      };
      setupMediaSession(audio);
    }
    return audio;
  }, [sourceUrl, verses, mediaSessionSupported, setupMediaSession]);

  const play = useCallback(async (fromVerse = 1) => {
    // The public-domain recording is chapter-level and has no authoritative
    // verse timestamp map. For verse-specific starts, exactness is more
    // important than approximate seeking, so use synchronized device speech.
    // Chapter-start playback continues to use the public-domain human recording.
    if (!sourceUrl || Number(fromVerse) > 1) {
      if (audioRef.current) destroyMedia();
      setMode('speech');
      speech.play(fromVerse);
      return;
    }
    setMode('media');
    try {
      const audio = ensureMedia();
      if (!audio) throw new Error('media_unavailable');
      if (audio.readyState < 1) {
        await new Promise((resolve, reject) => {
          const done = () => { cleanup(); resolve(); };
          const fail = () => { cleanup(); reject(new Error('metadata_failed')); };
          const cleanup = () => {
            audio.removeEventListener('loadedmetadata', done);
            audio.removeEventListener('error', fail);
          };
          audio.addEventListener('loadedmetadata', done, { once: true });
          audio.addEventListener('error', fail, { once: true });
          audio.load();
        });
      }
      if (!cuesRef.current.length) cuesRef.current = buildApproximateCues(verses, audio.duration);
      audio.currentTime = cueForVerse(cuesRef.current, fromVerse);
      audio.playbackRate = rateRef.current;
      lastVerseRef.current = null;
      await audio.play();
    } catch (error) {
      console.warn('[FreeBibleAudio] chapter MP3 unavailable; falling back to device voice', error);
      destroyMedia();
      setMode('speech');
      speech.play(fromVerse);
    }
  }, [sourceUrl, ensureMedia, verses, speech, destroyMedia]);

  const pause = useCallback(() => {
    if (mode === 'speech') return speech.pause();
    audioRef.current?.pause();
  }, [mode, speech]);

  const resume = useCallback(async () => {
    if (mode === 'speech') return speech.resume();
    try { await audioRef.current?.play(); } catch { /* next tap can retry */ }
  }, [mode, speech]);

  const stop = useCallback(() => {
    if (mode === 'speech') return speech.stop();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setState('idle');
    setCurrentVerse(null);
    lastVerseRef.current = null;
    if (mediaSessionSupported) {
      try { navigator.mediaSession.playbackState = 'none'; } catch { /* optional */ }
    }
  }, [mode, speech, mediaSessionSupported]);

  const setRate = useCallback((next) => {
    rateRef.current = next;
    setRateState(next);
    if (mode === 'speech') return speech.setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }, [mode, speech]);

  useEffect(() => () => destroyMedia(), [destroyMedia]);

  const effectiveState = mode === 'speech' ? speech.state : state;
  const effectiveVerse = mode === 'speech' ? speech.currentVerse : currentVerse;
  const effectiveRate = mode === 'speech' ? speech.rate : rate;

  return useMemo(() => ({
    supported: !!sourceUrl || speech.supported,
    state: effectiveState,
    currentVerse: effectiveVerse,
    rate: effectiveRate,
    play,
    pause,
    resume,
    stop,
    setRate,
    keepAwakeSupported: mode === 'speech' ? speech.keepAwakeSupported : false,
    mediaSessionSupported,
    mediaReady: mode === 'media' && mediaReady,
    mode,
    publicDomainMedia: !!sourceUrl,
  }), [sourceUrl, speech.supported, speech.keepAwakeSupported, effectiveState, effectiveVerse, effectiveRate, play, pause, resume, stop, setRate, mediaSessionSupported, mediaReady, mode]);
}
