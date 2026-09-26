import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { parseReference } from '@/lib/bible';

const KEY = 'bible-preceptor-study-v1';
const DEFAULT = {
  reading: { book: 'John', chapter: 1, verse: null },
  selected: null,
  trail: null,
  notes: {},
  bookmarks: {},
  personal: [],
  settings: { fontSize: 18 },
};

function load() {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT;
  }
}

const StudyContext = createContext(null);

const place = (s, refStr) => {
  const r = parseReference(refStr);
  return { ...s, reading: { book: r.book, chapter: r.chapter, verse: r.verse }, selected: r.verse };
};
const newTrail = (refStr, cause, subjectId = null, chainId = null) => ({
  origin: refStr, steps: [{ ref: refStr, cause, at: Date.now() }], cursor: 0, subjectId, chainId, lastCause: cause,
});
// Meaningful step: reuse an existing recorded step, otherwise append.
const appendStep = (trail, refStr, cause) => {
  const idx = trail.steps.findIndex((st) => st.ref === refStr);
  if (idx >= 0) return { ...trail, cursor: idx, lastCause: cause };
  const steps = [...trail.steps, { ref: refStr, cause, at: Date.now() }];
  return { ...trail, steps, cursor: steps.length - 1, lastCause: cause };
};
const moveCursor = (s, cursor, cause) => {
  if (!s.trail || cursor < 0 || cursor >= s.trail.steps.length) return s;
  const trail = { ...s.trail, cursor, lastCause: cause };
  return place({ ...s, trail }, trail.steps[cursor].ref);
};

export function StudyProvider({ children }) {
  const [state, setState] = useState(load);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState('precepts');

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const actions = useMemo(() => ({
    goToChapter: (book, chapter, verse = null) => setState((s) => ({ ...s, reading: { book, chapter, verse }, selected: verse })),
    selectVerse: (verse) => setState((s) => ({ ...s, selected: verse })),
    startStudy: (refStr, { subjectId = null, chainId = null, cause = 'new-study' } = {}) =>
      setState((s) => place({ ...s, trail: newTrail(refStr, cause, subjectId, chainId) }, refStr)),
    continueTo: (refStr, cause = 'reference', ctx = {}) =>
      setState((s) => {
        const trail = s.trail ? appendStep(s.trail, refStr, cause) : newTrail(refStr, cause, ctx.subjectId, ctx.chainId);
        return place({ ...s, trail }, refStr);
      }),
    followPrecept: (fromStr, toStr, { subjectId = null, chainId = null } = {}) =>
      setState((s) => {
        let trail = s.trail || newTrail(fromStr, 'origin');
        if (!trail.steps.some((st) => st.ref === fromStr)) trail = appendStep(trail, fromStr, 'precept-source');
        trail = appendStep(trail, toStr, 'precept');
        trail = { ...trail, subjectId: trail.subjectId || subjectId, chainId: trail.chainId || chainId };
        return place({ ...s, trail }, toStr);
      }),
    backOne: () => setState((s) => (s.trail ? moveCursor(s, s.trail.cursor - 1, 'back-one') : s)),
    returnToOrigin: () => setState((s) => moveCursor(s, 0, 'return-to-origin')),
    jumpToStep: (i) => setState((s) => moveCursor(s, i, 'trail-step')),
    clearTrail: () => setState((s) => ({ ...s, trail: null })),
    saveNote: (refStr, text) =>
      setState((s) => ({
        ...s,
        notes: { ...s.notes, [refStr]: { ref: refStr, text, created: s.notes[refStr]?.created || Date.now(), updated: Date.now() } },
      })),
    deleteNote: (refStr) =>
      setState((s) => {
        const notes = { ...s.notes };
        delete notes[refStr];
        return { ...s, notes };
      }),
    toggleBookmark: (refStr) =>
      setState((s) => {
        const bookmarks = { ...s.bookmarks };
        if (bookmarks[refStr]) delete bookmarks[refStr];
        else bookmarks[refStr] = { ref: refStr, created: Date.now() };
        return { ...s, bookmarks };
      }),
    addPrecept: (p) =>
      setState((s) => {
        if (s.personal.some((x) => x.source_ref === p.source_ref && x.target_ref === p.target_ref)) return s;
        return { ...s, personal: [...s.personal, { ...p, id: `personal-${Date.now()}`, provenance: 'personal', created: Date.now() }] };
      }),
    deletePrecept: (id) => setState((s) => ({ ...s, personal: s.personal.filter((p) => p.id !== id) })),
    setFontSize: (fontSize) => setState((s) => ({ ...s, settings: { ...s.settings, fontSize } })),
  }), []);

  return (
    <StudyContext.Provider value={{ state, actions, insightsOpen, setInsightsOpen, inspectorTab, setInspectorTab }}>
      {children}
    </StudyContext.Provider>
  );
}

export const useStudy = () => useContext(StudyContext);