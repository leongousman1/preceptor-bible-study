import { useSyncExternalStore } from 'react';

let snapshot = {
  active: false,
  state: 'idle',
  chapterRef: '',
  currentVerse: null,
  rate: 1,
  mode: 'speech',
  mediaSessionSupported: false,
  onPause: null,
  onResume: null,
  onStop: null,
};
const listeners = new Set();

export function setAudioSession(next) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

export function clearAudioSession() {
  snapshot = { ...snapshot, active: false, state: 'idle', currentVerse: null, onPause: null, onResume: null, onStop: null };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

export function useAudioSessionStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
