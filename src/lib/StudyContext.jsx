import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { parseReference } from '@/lib/bible';
import { track } from '@/lib/telemetry';
import { captureBefore, captureBeforeThrottled, genMutationId } from '@/lib/recoverySnapshot';
import { useEntitlement } from '@/lib/EntitlementContext';
import { canCreate, getLimit, RESOURCES } from '@/lib/planPolicy';

const DEFAULT = {
  reading: { book: 'John', chapter: 1, verse: 1 },
  readingMode: 'general',
  selected: 1,
  trail: null,
  notes: {},
  bookmarks: {},
  highlights: {},
  underlines: {},
  icons: {},
  personal: [],
  personalSubjects: [],
  savedTrails: [],
  savedKnowledge: [],
  knowledgeReviewId: null,
  settings: { fontSize: 18 },
  activated: false,
};

const place = (s, refStr) => {
  const r = parseReference(refStr);
  if (!r) return s;
  return { ...s, reading: { book: r.book, chapter: r.chapter, verse: r.verse }, selected: r.verse };
};
const newTrail = (refStr, cause, subjectId = null, chainId = null, worldviewTopicId = null, worldviewClaimId = null) => ({
  origin: refStr, steps: [{ ref: refStr, cause, at: Date.now() }], cursor: 0, subjectId, chainId, lastCause: cause, savedTrailId: null,
  originWorldviewTopicId: worldviewTopicId, originWorldviewClaimId: worldviewClaimId,
});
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

const ts = (d) => (d ? Date.parse(d) || Date.now() : Date.now());
const mapKnowledge = (k) => ({
  id: k.id, title: k.title, origin_ref: k.origin_ref, saved_trail_id: k.saved_trail_id || null,
  evidence_refs: Array.isArray(k.evidence_refs) ? k.evidence_refs : [],
  observation: k.observation || '', interpretation: k.interpretation || '', alternatives: k.alternatives || '',
  interpretive_confidence: k.interpretive_confidence || 'Reasonable',
  conclusion: k.conclusion || '', response: k.response || '',
  connection_links: Array.isArray(k.connection_links) ? k.connection_links : [],
  provenance: k.provenance || 'user',
  last_reviewed_at: k.last_reviewed_at || null, recall_text: k.recall_text || '', revealed: !!k.revealed,
  correction: k.correction || '', revised_confidence: k.revised_confidence || null, corrected_at: k.corrected_at || null,
  versions: Array.isArray(k.versions) ? k.versions : [], created: ts(k.created_date), updated: ts(k.updated_date),
});

const mapPersonal = (p) => ({
  id: p.id, source_ref: p.source_ref, target_ref: p.target_ref, title: p.title || '',
  explanation: p.explanation || '', relationship_claim: p.relationship_claim || '',
  contextual_justification: p.contextual_justification || '', evidentiary_role: p.evidentiary_role || '',
  interpretive_confidence: p.interpretive_confidence || null,
  source_interpretation: p.source_interpretation || '', target_interpretation: p.target_interpretation || '',
  target_contribution: p.target_contribution || '', retrieval_origin: p.retrieval_origin || '', trigger: p.trigger || '',
  subject_id: p.subject_id || null, personal_subject_id: p.personal_subject_id || null,
  chain_id: p.chain_id || null, provenance: 'personal', status: p.status || 'candidate',
  created: ts(p.created_date), updated: ts(p.updated_date),
});

const normTitle = (t) => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const mapPersonalSubject = (s) => ({
  id: s.id, title: s.title || '', normalized_title: s.normalized_title || '',
  anchor_ref: s.anchor_ref || '', description: s.description || '',
  status: s.status || 'active',
  created: ts(s.created_date), updated: ts(s.updated_date),
});

const invokeSecureCreate = async (resource, data) => {
  const res = await base44.functions.invoke('secureCreate', { resource, data });
  return (res && (res.data || res)) || {};
};

const StudyContext = createContext(null);

export function StudyProvider({ children }) {
  const { user } = useAuth();
  const { plan } = useEntitlement();
  const [state, setState] = useState(DEFAULT);
  const [hydrating, setHydrating] = useState(true);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState('precepts');
  const [knowledgeHandoff, setKnowledgeHandoff] = useState(false);
  const [upgradePrompt, setUpgradePrompt] = useState(null);

  const profileId = useRef(null);
  const activatedRef = useRef(false);
  const noteIds = useRef({});
  const bookmarkIds = useRef({});
  const noteQueues = useRef({});
  const bookmarkQueues = useRef({});
  const preceptCreating = useRef(new Set());
  const stateRef = useRef(state);
  const profileTimer = useRef(null);
  const readerProfileTimer = useRef(null);
  const userIdRef = useRef(null);
  const planRef = useRef(null);

  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { userIdRef.current = user?.id || null; }, [user?.id]);
  useEffect(() => { planRef.current = plan; }, [plan]);

  // Hydrate account-scoped data on sign-in; clear on sign-out.
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setState(DEFAULT);
      setHydrating(false);
      profileId.current = null;
      noteIds.current = {};
      bookmarkIds.current = {};
      return;
    }
    setHydrating(true);
    (async () => {
      try {
        const E = base44.entities;
        const [notes, bookmarks, personal, profiles, savedTrails, savedKnowledge, personalSubjects, highlights, underlines, icons] = await Promise.all([
          E.StudyNote.list(),
          E.StudyBookmark.list(),
          E.PersonalPrecept.list(),
          E.StudyProfile.list(),
          E.SavedTrail.list(),
          E.SavedKnowledge.list(),
          E.PersonalSubject.list(),
          E.StudyHighlight.list(),
          E.StudyUnderline.list(),
          E.StudyIcon.list(),
        ]);
        if (cancelled) return;
        let profile = profiles[0];
        if (!profile) profile = await E.StudyProfile.create({ font_size: 18, trail: null });
        if (cancelled) return;
        profileId.current = profile.id;
        // Soft-deleted records (deleted_at set) are excluded from all normal
        // application state. They remain in the database for recovery but never
        // surface in hydration, reader, search, or list views.
        const activeNotes = notes.filter((n) => !n.deleted_at);
        const activeBookmarks = bookmarks.filter((b) => !b.deleted_at);
        const activePersonal = personal.filter((p) => !p.deleted_at);
        const activeTrails = savedTrails.filter((st) => !st.deleted_at);
        const activeKnowledge = savedKnowledge.filter((k) => !k.deleted_at);
        // Personal subjects: exclude soft-deleted; keep archived in state so they
        // remain resolvable by id on existing records (selectors filter active).
        const activeSubjects = personalSubjects.filter((s) => !s.deleted_at);
        noteIds.current = Object.fromEntries(activeNotes.map((n) => [n.ref, n.id]));
        bookmarkIds.current = Object.fromEntries(activeBookmarks.map((b) => [b.ref, b.id]));
        const notesMap = Object.fromEntries(activeNotes.map((n) => [n.ref, { id: n.id, ref: n.ref, text: n.text, created: ts(n.created_date), updated: ts(n.updated_date) }]));
        const bookmarksMap = Object.fromEntries(activeBookmarks.map((b) => [b.ref, { id: b.id, ref: b.ref, created: ts(b.created_date) }]));
        const personalArr = activePersonal.map(mapPersonal);
        const personalSubjectsArr = activeSubjects.map(mapPersonalSubject);
        const activeHighlights = highlights.filter((h) => !h.deleted_at);
        const highlightsMap = Object.fromEntries(activeHighlights.map((h) => [h.ref, {
          id: h.id, ref: h.ref, color: h.color,
          selected_text: h.selected_text || null,
          start_offset: Number.isFinite(h.start_offset) ? h.start_offset : null,
          end_offset: Number.isFinite(h.end_offset) ? h.end_offset : null,
        }]));
        const activeUnderlines = underlines.filter((u) => !u.deleted_at);
        const underlinesMap = Object.fromEntries(activeUnderlines.map((u) => [u.ref, {
          id: u.id, ref: u.ref, selected_text: u.selected_text,
          start_offset: u.start_offset, end_offset: u.end_offset,
        }]));
        const activeIcons = icons.filter((i) => !i.deleted_at);
        const iconsMap = Object.fromEntries(activeIcons.map((i) => [i.ref, {
          id: i.id, ref: i.ref, icon_type: i.icon_type,
          x_norm: Number.isFinite(i.x_norm) ? i.x_norm : 0.9,
          y_norm: Number.isFinite(i.y_norm) ? i.y_norm : 0.2,
        }]));
        const savedTrailsArr = activeTrails.map((st) => ({ id: st.id, title: st.title, origin: st.origin, current_ref: st.current_ref, steps: Array.isArray(st.steps) ? st.steps : [], subject_id: st.subject_id || null, chain_id: st.chain_id || null, origin_worldview_topic_id: st.origin_worldview_topic_id || null, origin_worldview_claim_id: st.origin_worldview_claim_id || null, last_opened_at: st.last_opened_at || null, created: ts(st.created_date), updated: ts(st.updated_date) }));
        const savedKnowledgeArr = activeKnowledge.map(mapKnowledge);
        let trail = profile.trail || null;
        // Reconcile saved-copy linkage: if the persisted savedTrailId no longer
        // exists (deleted in another session), drop the stale link so status
        // correctly reads "Not Saved".
        if (trail?.savedTrailId && !savedTrailsArr.find((st) => st.id === trail.savedTrailId)) {
          trail = { ...trail, savedTrailId: null };
        }
        const fontSize = profile.font_size ?? 18;
        const activated = profile.activated ?? false;
        activatedRef.current = activated;
        const savedReader = profile.reader_position && profile.reader_position.book && profile.reader_position.chapter
          ? {
              book: profile.reader_position.book,
              chapter: Number(profile.reader_position.chapter),
              verse: Number(profile.reader_position.verse) || 1,
            }
          : null;
        const placed = savedReader
          ? { reading: savedReader, selected: savedReader.verse }
          : (trail ? place({ ...DEFAULT }, trail.steps[trail.cursor]?.ref || trail.origin) : DEFAULT);
        setState({ ...DEFAULT, activated, notes: notesMap, bookmarks: bookmarksMap, highlights: highlightsMap, underlines: underlinesMap, icons: iconsMap, personal: personalArr, personalSubjects: personalSubjectsArr, savedTrails: savedTrailsArr, savedKnowledge: savedKnowledgeArr, trail, settings: { fontSize }, reading: placed.reading, readingMode: 'general', selected: placed.selected });
        if (trail) track('study_resumed', { ref: trail.steps[trail.cursor]?.ref || trail.origin, subject_id: trail.subjectId, chain_id: trail.chainId });
      } catch (e) {
        console.error('Study hydration failed:', e);
      } finally {
        if (!cancelled) setHydrating(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const actions = useMemo(() => {
    // Serial per-key queue: prevents create/update races on the same record.
    // Preserves ordering (AC-NB-005) and continuity after a failed write.
    // Returns a task resolving to { ok, error } so callers (saveNote) can
    // distinguish success from failure; the internal chain stays resolved
    // regardless so later enqueues still execute (queue never dead-ends).
    const enqueue = (store, key, fn) => {
      const q = store.current;
      const run = async () => { try { await fn(); return { ok: true }; } catch (e) { console.error(e); return { ok: false, error: e }; } };
      const task = (q[key] || Promise.resolve()).then(run);
      q[key] = task.then(() => {}, () => {});
      return task;
    };
    const scheduleReaderPositionSave = (reading) => {
      clearTimeout(readerProfileTimer.current);
      readerProfileTimer.current = setTimeout(() => {
        if (!profileId.current || !reading?.book || !reading?.chapter) return;
        const reader_position = {
          book: reading.book,
          chapter: Number(reading.chapter),
          verse: Number(reading.verse) || 1,
        };
        base44.entities.StudyProfile.update(profileId.current, { reader_position })
          .catch((e) => console.error('Reader position save failed:', e));
      }, 500);
    };

    // Debounced persist of trail + font_size to the user's profile record.
    const scheduleProfileSave = () => {
      clearTimeout(profileTimer.current);
      profileTimer.current = setTimeout(() => {
        if (!profileId.current) return;
        const { trail, settings } = stateRef.current;
        // Throttled recovery snapshot (~1/10min) of the profile's mutable state
        // before high-frequency autosave. Best-effort; never blocks the save.
        const beforeRec = { id: profileId.current, font_size: settings.fontSize, trail, activated: activatedRef.current };
        captureBeforeThrottled({ entityType: 'StudyProfile', record: beforeRec, operation: 'update', userId: userIdRef.current, key: 'StudyProfile:' + profileId.current }).catch(() => {});
        base44.entities.StudyProfile.update(profileId.current, { trail, font_size: settings.fontSize })
          .catch((e) => console.error('Profile save failed:', e));
      }, 700);
    };

    return {
      goToChapter: (book, chapter, verse = 1, { mode = null } = {}) => {
        const nextReading = { book, chapter, verse: verse || 1 };
        setState((s) => {
          const nextMode = mode || s.readingMode || 'general';
          if (nextMode === 'general') scheduleReaderPositionSave(nextReading);
          return { ...s, reading: nextReading, readingMode: nextMode, selected: nextReading.verse };
        });
      },
      selectVerse: (verse) => {
        setState((s) => {
          const nextReading = { ...s.reading, verse: verse || 1 };
          if (s.readingMode !== 'daily') scheduleReaderPositionSave(nextReading);
          return { ...s, reading: nextReading, selected: nextReading.verse };
        });
      },
      startStudy: (refStr, { subjectId = null, chainId = null, cause = 'new-study', worldviewTopicId = null, worldviewClaimId = null } = {}) => {
        setKnowledgeHandoff(false);
        setState((s) => {
          const trail = newTrail(refStr, cause, subjectId, chainId, worldviewTopicId, worldviewClaimId);
          const next = place({ ...s, trail, readingMode: 'general' }, refStr);
          scheduleReaderPositionSave(next.reading);
          scheduleProfileSave();
          return next;
        });
        track('chain_started', { ref: refStr, subject_id: subjectId, chain_id: chainId });
      },
      continueTo: (refStr, cause = 'reference', ctx = {}) => {
        setState((s) => {
          const trail = s.trail ? appendStep(s.trail, refStr, cause) : newTrail(refStr, cause, ctx.subjectId, ctx.chainId);
          scheduleProfileSave();
          const next = place({ ...s, trail, readingMode: 'general' }, refStr);
          scheduleReaderPositionSave(next.reading);
          return next;
        });
        track('chain_continued', { ref: refStr, subject_id: ctx.subjectId, chain_id: ctx.chainId });
      },
      followPrecept: (fromStr, toStr, { subjectId = null, chainId = null } = {}) => {
        setState((s) => {
          let trail = s.trail || newTrail(fromStr, 'origin');
          if (!trail.steps.some((st) => st.ref === fromStr)) trail = appendStep(trail, fromStr, 'precept-source');
          trail = appendStep(trail, toStr, 'precept');
          trail = { ...trail, subjectId: trail.subjectId || subjectId, chainId: trail.chainId || chainId };
          scheduleProfileSave();
          const next = place({ ...s, trail, activated: true, readingMode: 'general' }, toStr);
          scheduleReaderPositionSave(next.reading);
          return next;
        });
        track('precept_followed', { from_ref: fromStr, to_ref: toStr, subject_id: subjectId, chain_id: chainId });
        if (!activatedRef.current) {
          activatedRef.current = true;
          if (profileId.current) base44.entities.StudyProfile.update(profileId.current, { activated: true }).catch((e) => console.error('Activation persist failed:', e));
          track('activation_reached', { from_ref: fromStr, to_ref: toStr, subject_id: subjectId, chain_id: chainId });
        }
      },
      backOne: () => {
        const target = stateRef.current.trail?.steps[stateRef.current.trail.cursor - 1]?.ref || null;
        setState((s) => { if (!s.trail) return s; scheduleProfileSave(); return moveCursor(s, s.trail.cursor - 1, 'back-one'); });
        if (target) track('back_one', { ref: target });
      },
      returnToOrigin: () => {
        const origin = stateRef.current.trail?.origin || null;
        setState((s) => { scheduleProfileSave(); return moveCursor(s, 0, 'return-to-origin'); });
        if (origin) track('return_to_origin', { ref: origin, subject_id: stateRef.current.trail?.subjectId, chain_id: stateRef.current.trail?.chainId });
      },
      jumpToStep: (i) => {
        const ref = stateRef.current.trail?.steps[i]?.ref || null;
        setState((s) => { scheduleProfileSave(); return moveCursor(s, i, 'trail-step'); });
        if (ref) track('chain_continued', { ref, subject_id: stateRef.current.trail?.subjectId, chain_id: stateRef.current.trail?.chainId });
      },
      clearTrail: () => { setKnowledgeHandoff(false); setState((s) => { scheduleProfileSave(); return { ...s, trail: null }; }); },
      saveNote: (refStr, text) => {
        return enqueue(noteQueues, refStr, async () => {
          const id = noteIds.current[refStr];
          if (id) {
            const beforeRec = stateRef.current.notes[refStr] ? { ...stateRef.current.notes[refStr] } : { id, ref: refStr };
            await captureBeforeThrottled({ entityType: 'StudyNote', record: beforeRec, operation: 'update', userId: userIdRef.current, key: 'StudyNote:' + refStr }).catch(() => {});
            await base44.entities.StudyNote.update(id, { text });
            setState((s) => ({ ...s, notes: { ...s.notes, [refStr]: { ...s.notes[refStr], text, updated: Date.now() } } }));
          } else {
            const rec = await base44.entities.StudyNote.create({ ref: refStr, text });
            noteIds.current[refStr] = rec.id;
            setState((s) => ({ ...s, notes: { ...s.notes, [refStr]: { id: rec.id, ref: refStr, text, created: ts(rec.created_date), updated: ts(rec.updated_date) } } }));
            track('note_created', { ref: refStr });
          }
        });
      },
      deleteNote: (refStr) => {
        enqueue(noteQueues, refStr, async () => {
          const id = noteIds.current[refStr];
          if (id) {
            const beforeRec = stateRef.current.notes[refStr] ? { ...stateRef.current.notes[refStr] } : { id, ref: refStr };
            const snap = await captureBefore({ entityType: 'StudyNote', record: beforeRec, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current });
            if (!snap) return { ok: false }; // snapshot must succeed before soft delete
            await base44.entities.StudyNote.update(id, { deleted_at: Date.now(), deleted_by: userIdRef.current });
            noteIds.current[refStr] = null;
          }
          setState((s) => { const notes = { ...s.notes }; delete notes[refStr]; return { ...s, notes }; });
        });
      },
      toggleBookmark: (refStr) => {
        enqueue(bookmarkQueues, refStr, async () => {
          const id = bookmarkIds.current[refStr];
          if (id) {
            const beforeRec = stateRef.current.bookmarks[refStr] ? { ...stateRef.current.bookmarks[refStr] } : { id, ref: refStr };
            const snap = await captureBefore({ entityType: 'StudyBookmark', record: beforeRec, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current });
            if (!snap) return { ok: false };
            await base44.entities.StudyBookmark.update(id, { deleted_at: Date.now(), deleted_by: userIdRef.current });
            bookmarkIds.current[refStr] = null;
            setState((s) => { const b = { ...s.bookmarks }; delete b[refStr]; return { ...s, bookmarks: b }; });
          } else {
            const rec = await base44.entities.StudyBookmark.create({ ref: refStr });
            bookmarkIds.current[refStr] = rec.id;
            setState((s) => ({ ...s, bookmarks: { ...s.bookmarks, [refStr]: { id: rec.id, ref: refStr, created: ts(rec.created_date) } } }));
            track('bookmark_created', { ref: refStr });
          }
        });
      },
      addHighlight: (refStr, color) => {
        if (stateRef.current.highlights[refStr]) return Promise.resolve(null);
        return base44.entities.StudyHighlight.create({ ref: refStr, color })
          .then((rec) => { setState((s) => ({ ...s, highlights: { ...s.highlights, [refStr]: { id: rec.id, ref: refStr, color, selected_text: null, start_offset: null, end_offset: null } } })); return rec; })
          .catch((e) => { console.error('Highlight create failed:', e); return null; });
      },
      markPhraseHighlight: (refStr, color, span) => {
        if (!span || !Number.isFinite(span.start) || !Number.isFinite(span.end) || span.end <= span.start) return Promise.resolve(null);
        const h = stateRef.current.highlights[refStr];
        const payload = { color, selected_text: span.text, start_offset: span.start, end_offset: span.end };
        if (!h) {
          return base44.entities.StudyHighlight.create({ ref: refStr, ...payload })
            .then((rec) => {
              const next = { id: rec.id, ref: refStr, ...payload };
              setState((s) => ({ ...s, highlights: { ...s.highlights, [refStr]: next } }));
              return rec;
            })
            .catch((e) => { console.error('Phrase highlight create failed:', e); return null; });
        }
        return captureBefore({ entityType: 'StudyHighlight', record: h, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.StudyHighlight.update(h.id, payload))
          .then(() => {
            setState((s) => ({ ...s, highlights: { ...s.highlights, [refStr]: { ...h, ...payload } } }));
            return true;
          })
          .catch((e) => { console.error('Phrase highlight update failed:', e); return null; });
      },
      recolorHighlight: (refStr, color) => {
        const h = stateRef.current.highlights[refStr];
        if (!h) return Promise.resolve(null);
        return captureBefore({ entityType: 'StudyHighlight', record: h, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.StudyHighlight.update(h.id, { color }))
          .then(() => { setState((s) => ({ ...s, highlights: { ...s.highlights, [refStr]: { ...h, color } } })); return true; })
          .catch((e) => { console.error('Highlight recolor failed:', e); return null; });
      },
      removeHighlight: (refStr) => {
        const h = stateRef.current.highlights[refStr];
        if (!h) return;
        captureBefore({ entityType: 'StudyHighlight', record: h, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return;
            base44.entities.StudyHighlight.update(h.id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => setState((s) => { const hl = { ...s.highlights }; delete hl[refStr]; return { ...s, highlights: hl }; }))
              .catch((e) => console.error('Highlight delete failed:', e));
          })
          .catch((e) => console.error('Highlight snapshot failed:', e));
      },
      setTriggerUnderline: (refStr, span) => {
        if (!span || !Number.isFinite(span.start) || !Number.isFinite(span.end) || span.end <= span.start) return Promise.resolve(null);
        const u = stateRef.current.underlines[refStr];
        const payload = { selected_text: span.text, start_offset: span.start, end_offset: span.end };
        if (!u) {
          return base44.entities.StudyUnderline.create({ ref: refStr, ...payload })
            .then((rec) => {
              const next = { id: rec.id, ref: refStr, ...payload };
              setState((s) => ({ ...s, underlines: { ...s.underlines, [refStr]: next } }));
              return rec;
            })
            .catch((e) => { console.error('Trigger underline create failed:', e); return null; });
        }
        return captureBefore({ entityType: 'StudyUnderline', record: u, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.StudyUnderline.update(u.id, payload))
          .then(() => {
            setState((s) => ({ ...s, underlines: { ...s.underlines, [refStr]: { ...u, ...payload } } }));
            return true;
          })
          .catch((e) => { console.error('Trigger underline update failed:', e); return null; });
      },
      removeTriggerUnderline: (refStr) => {
        const u = stateRef.current.underlines[refStr];
        if (!u) return;
        captureBefore({ entityType: 'StudyUnderline', record: u, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return;
            base44.entities.StudyUnderline.update(u.id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => setState((s) => { const next = { ...s.underlines }; delete next[refStr]; return { ...s, underlines: next }; }))
              .catch((e) => console.error('Trigger underline delete failed:', e));
          })
          .catch((e) => console.error('Trigger underline snapshot failed:', e));
      },
      setFunctionalIcon: (refStr, iconType) => {
        const allowed = new Set(['KEY_ANCHOR','FINE_WINE','REBUTTAL_CUT','PRIORITY_VERSE','SOMBER_WARNING','OPEN_QUESTION']);
        if (!allowed.has(iconType)) return Promise.resolve(null);
        const current = stateRef.current.icons[refStr];
        if (!current) {
          const payload = { ref: refStr, icon_type: iconType, x_norm: 0.9, y_norm: 0.2 };
          return base44.entities.StudyIcon.create(payload)
            .then((rec) => {
              setState((s) => ({ ...s, icons: { ...s.icons, [refStr]: { id: rec.id, ...payload } } }));
              return rec;
            })
            .catch((e) => { console.error('Functional icon create failed:', e); return null; });
        }
        return captureBefore({ entityType: 'StudyIcon', record: current, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.StudyIcon.update(current.id, { icon_type: iconType }))
          .then(() => {
            setState((s) => ({ ...s, icons: { ...s.icons, [refStr]: { ...current, icon_type: iconType } } }));
            return true;
          })
          .catch((e) => { console.error('Functional icon update failed:', e); return null; });
      },
      moveFunctionalIcon: (refStr, xNorm, yNorm) => {
        const current = stateRef.current.icons[refStr];
        if (!current) return Promise.resolve(null);
        const x_norm = Math.max(0, Math.min(1, xNorm));
        const y_norm = Math.max(0, Math.min(1, yNorm));
        return base44.entities.StudyIcon.update(current.id, { x_norm, y_norm })
          .then(() => {
            setState((s) => ({ ...s, icons: { ...s.icons, [refStr]: { ...current, x_norm, y_norm } } }));
            return true;
          })
          .catch((e) => { console.error('Functional icon move failed:', e); return null; });
      },
      removeFunctionalIcon: (refStr) => {
        const current = stateRef.current.icons[refStr];
        if (!current) return;
        captureBefore({ entityType: 'StudyIcon', record: current, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return;
            base44.entities.StudyIcon.update(current.id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => setState((s) => { const next = { ...s.icons }; delete next[refStr]; return { ...s, icons: next }; }))
              .catch((e) => console.error('Functional icon delete failed:', e));
          })
          .catch((e) => console.error('Functional icon snapshot failed:', e));
      },
      addPrecept: (p) => {
        const key = `${p.source_ref}|${p.target_ref}`;
        if (preceptCreating.current.has(key)) return Promise.resolve(null);
        if (!canCreate(planRef.current, RESOURCES.PERSONAL_PRECEPT, stateRef.current.personal.length)) {
          setUpgradePrompt({ resource: RESOURCES.PERSONAL_PRECEPT, limit: getLimit(planRef.current, RESOURCES.PERSONAL_PRECEPT), count: stateRef.current.personal.length, plan: planRef.current });
          return Promise.resolve(null);
        }
        preceptCreating.current.add(key);
        // Returns the create promise so callers can await it and distinguish
        // success from failure (no false-success toast before persistence).
        return invokeSecureCreate(RESOURCES.PERSONAL_PRECEPT, {
          source_ref: p.source_ref, target_ref: p.target_ref, title: p.title || '',
          explanation: p.explanation || '', subject_id: p.subject_id || null, personal_subject_id: p.personal_subject_id || null, chain_id: p.chain_id || null,
          relationship_claim: p.relationship_claim || '', contextual_justification: p.contextual_justification || '',
          evidentiary_role: p.evidentiary_role || '', interpretive_confidence: p.interpretive_confidence || null,
          target_contribution: p.target_contribution || '', retrieval_origin: p.retrieval_origin || null, trigger: p.trigger || null,
        })
          .then((v) => {
            if (!v.ok) {
              preceptCreating.current.delete(key);
              if (v.error === 'CAPACITY_LIMIT_REACHED') setUpgradePrompt({ resource: RESOURCES.PERSONAL_PRECEPT, limit: v.limit, count: v.current_count, plan: v.plan });
              return null;
            }
            preceptCreating.current.delete(key);
            setState((s) => ({ ...s, personal: [...s.personal, mapPersonal(v.record)] }));
            return v.record;
          })
          .catch((e) => {
            preceptCreating.current.delete(key);
            console.error('Precept create failed:', e);
            throw e;
          });
      },
      deletePrecept: (id) => {
        const beforeRec = stateRef.current.personal.find((p) => p.id === id);
        if (!beforeRec) return;
        captureBefore({ entityType: 'PersonalPrecept', record: beforeRec, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return; // snapshot must succeed; do not soft delete
            base44.entities.PersonalPrecept.update(id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => setState((s) => ({ ...s, personal: s.personal.filter((p) => p.id !== id) })))
              .catch((e) => console.error('Precept delete failed:', e));
          })
          .catch((e) => console.error('Precept snapshot failed:', e));
      },
      updatePrecept: (id, patch) => {
        const beforeRec = stateRef.current.personal.find((p) => p.id === id);
        return captureBefore({ entityType: 'PersonalPrecept', record: beforeRec, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.PersonalPrecept.update(id, patch))
          .then((rec) => { setState((s) => ({ ...s, personal: s.personal.map((p) => p.id === id ? mapPersonal(rec) : p) })); return rec; })
          .catch((e) => { console.error('Precept update failed:', e); return null; });
      },
      createPersonalSubject: ({ title, anchor_ref, description }) => {
        const t = (title || '').trim();
        if (!t) return Promise.resolve(null);
        if (!canCreate(planRef.current, RESOURCES.PERSONAL_SUBJECT, stateRef.current.personalSubjects.length)) {
          setUpgradePrompt({ resource: RESOURCES.PERSONAL_SUBJECT, limit: getLimit(planRef.current, RESOURCES.PERSONAL_SUBJECT), count: stateRef.current.personalSubjects.length, plan: planRef.current });
          return Promise.resolve(null);
        }
        return invokeSecureCreate(RESOURCES.PERSONAL_SUBJECT, { title: t, normalized_title: normTitle(t), anchor_ref: (anchor_ref || '').trim() || null, description: (description || '').trim() || null })
          .then((v) => {
            if (!v.ok) {
              if (v.error === 'CAPACITY_LIMIT_REACHED') setUpgradePrompt({ resource: RESOURCES.PERSONAL_SUBJECT, limit: v.limit, count: v.current_count, plan: v.plan });
              return null;
            }
            setState((s) => ({ ...s, personalSubjects: [...s.personalSubjects, mapPersonalSubject(v.record)] }));
            return v.record;
          })
          .catch((e) => { console.error('PersonalSubject create failed:', e); return null; });
      },
      renamePersonalSubject: (id, title) => {
        const t = (title || '').trim();
        if (!t) return Promise.resolve(null);
        const beforeRec = stateRef.current.personalSubjects.find((s) => s.id === id);
        return captureBefore({ entityType: 'PersonalSubject', record: beforeRec, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.PersonalSubject.update(id, { title: t, normalized_title: normTitle(t) }))
          .then((rec) => { setState((s) => ({ ...s, personalSubjects: s.personalSubjects.map((x) => x.id === id ? mapPersonalSubject(rec) : x) })); return true; })
          .catch((e) => { console.error('PersonalSubject rename failed:', e); return null; });
      },
      setArchivedPersonalSubject: (id, archived) => {
        const beforeRec = stateRef.current.personalSubjects.find((s) => s.id === id);
        return captureBefore({ entityType: 'PersonalSubject', record: beforeRec, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.PersonalSubject.update(id, { status: archived ? 'archived' : 'active' }))
          .then((rec) => { setState((s) => ({ ...s, personalSubjects: s.personalSubjects.map((x) => x.id === id ? mapPersonalSubject(rec) : x) })); return true; })
          .catch((e) => { console.error('PersonalSubject archive failed:', e); return null; });
      },
      deletePersonalSubject: (id) => {
        const beforeRec = stateRef.current.personalSubjects.find((s) => s.id === id);
        if (!beforeRec) return;
        captureBefore({ entityType: 'PersonalSubject', record: beforeRec, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return; // snapshot must succeed; do not soft delete
            base44.entities.PersonalSubject.update(id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => setState((s) => ({ ...s, personalSubjects: s.personalSubjects.filter((x) => x.id !== id) })))
              .catch((e) => console.error('PersonalSubject delete failed:', e));
          })
          .catch((e) => console.error('PersonalSubject snapshot failed:', e));
      },
      setFontSize: (fontSize) => {
        setState((s) => ({ ...s, settings: { ...s.settings, fontSize } }));
        scheduleProfileSave();
      },
      saveTrail: (title) => {
        const t = stateRef.current.trail;
        if (!t || !title?.trim()) return Promise.resolve(null);
        if (!canCreate(planRef.current, RESOURCES.SAVED_TRAIL, stateRef.current.savedTrails.length)) {
          setUpgradePrompt({ resource: RESOURCES.SAVED_TRAIL, limit: getLimit(planRef.current, RESOURCES.SAVED_TRAIL), count: stateRef.current.savedTrails.length, plan: planRef.current });
          return Promise.resolve(null);
        }
        const payload = {
          title: title.trim(),
          origin: t.origin,
          current_ref: t.steps[t.cursor]?.ref || t.origin,
          steps: t.steps.map((st) => ({ ref: st.ref, cause: st.cause || null })),
          subject_id: t.subjectId || null,
          chain_id: t.chainId || null,
          origin_worldview_topic_id: t.originWorldviewTopicId || null,
          origin_worldview_claim_id: t.originWorldviewClaimId || null,
          last_opened_at: Date.now(),
        };
        return invokeSecureCreate(RESOURCES.SAVED_TRAIL, payload)
          .then((v) => {
            if (!v.ok) {
              if (v.error === 'CAPACITY_LIMIT_REACHED') setUpgradePrompt({ resource: RESOURCES.SAVED_TRAIL, limit: v.limit, count: v.current_count, plan: v.plan });
              return null;
            }
            const rec = v.record;
            setState((s) => ({ ...s, savedTrails: [...s.savedTrails, { id: rec.id, ...payload, created: ts(rec.created_date), updated: ts(rec.updated_date) }], trail: s.trail ? { ...s.trail, savedTrailId: rec.id } : s.trail }));
            setKnowledgeHandoff(true);
            track('saved_trail_created', { ref: payload.origin, subject_id: payload.subject_id, chain_id: payload.chain_id });
            if (payload.origin_worldview_topic_id) track('worldview_trail_saved', { worldview_topic_id: payload.origin_worldview_topic_id, worldview_claim_id: payload.origin_worldview_claim_id || null });
            return rec;
          })
          .catch((e) => { console.error('Save trail failed:', e); return null; });
      },
      reopenSavedTrail: (st) => {
        if (!st) return;
        const steps = Array.isArray(st.steps) && st.steps.length
          ? st.steps.map((s) => ({ ref: s.ref, cause: s.cause || 'saved', at: Date.now() }))
          : [{ ref: st.origin, cause: 'saved', at: Date.now() }];
        let cursorIdx = steps.findIndex((s) => s.ref === st.current_ref);
        if (cursorIdx < 0) cursorIdx = steps.length - 1;
        const trail = { origin: st.origin, steps, cursor: cursorIdx, subjectId: st.subject_id || null, chainId: st.chain_id || null, lastCause: 'saved-trail', savedTrailId: st.id, originWorldviewTopicId: st.origin_worldview_topic_id || null, originWorldviewClaimId: st.origin_worldview_claim_id || null };
        setState((s) => place({ ...s, trail }, trail.steps[trail.cursor].ref));
        scheduleProfileSave();
        base44.entities.SavedTrail.update(st.id, { last_opened_at: Date.now() }).catch(() => {});
        track('saved_trail_reopened', { ref: trail.steps[trail.cursor].ref, subject_id: trail.subjectId, chain_id: trail.chainId });
        if (st.origin_worldview_topic_id) track('worldview_trail_retrieved', { worldview_topic_id: st.origin_worldview_topic_id, worldview_claim_id: st.origin_worldview_claim_id || null });
      },
      deleteSavedTrail: (id) => {
        const beforeRec = stateRef.current.savedTrails.find((t) => t.id === id);
        if (!beforeRec) return;
        captureBefore({ entityType: 'SavedTrail', record: beforeRec, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return; // snapshot must succeed; do not soft delete
            base44.entities.SavedTrail.update(id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => {
                setState((s) => {
                  const trail = s.trail?.savedTrailId === id ? { ...s.trail, savedTrailId: null } : s.trail;
                  return { ...s, savedTrails: s.savedTrails.filter((t) => t.id !== id), trail };
                });
                scheduleProfileSave();
              })
              .catch((e) => console.error('Saved trail delete failed:', e));
          })
          .catch((e) => console.error('Saved trail snapshot failed:', e));
      },
      renameSavedTrail: (id, title) => {
        const t = (title || '').trim();
        if (!t) return Promise.resolve(null);
        const beforeRec = stateRef.current.savedTrails.find((tr) => tr.id === id);
        return captureBefore({ entityType: 'SavedTrail', record: beforeRec, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.SavedTrail.update(id, { title: t }))
          .then(() => {
            setState((s) => ({ ...s, savedTrails: s.savedTrails.map((tr) => tr.id === id ? { ...tr, title: t, updated: Date.now() } : tr) }));
            return true;
          })
          .catch((e) => { console.error('Saved trail rename failed:', e); return null; });
      },
      saveKnowledge: (payload) => {
        return base44.entities.SavedKnowledge.create(payload)
          .then((rec) => {
            setState((s) => ({ ...s, savedKnowledge: [...s.savedKnowledge, mapKnowledge(rec)] }));
            track('saved_knowledge_created', { ref: payload.origin_ref, provenance: payload.provenance });
            return rec;
          })
          .catch((e) => { console.error('Save knowledge failed:', e); return null; });
      },
      updateKnowledge: (id, patch) => {
        const beforeRec = stateRef.current.savedKnowledge.find((k) => k.id === id);
        return captureBefore({ entityType: 'SavedKnowledge', record: beforeRec, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.SavedKnowledge.update(id, patch))
          .then((rec) => { setState((s) => ({ ...s, savedKnowledge: s.savedKnowledge.map((k) => k.id === id ? mapKnowledge(rec) : k) })); return rec; })
          .catch((e) => { console.error('Update knowledge failed:', e); return null; });
      },
      deleteKnowledge: (id) => {
        const beforeRec = stateRef.current.savedKnowledge.find((k) => k.id === id);
        if (!beforeRec) return;
        captureBefore({ entityType: 'SavedKnowledge', record: beforeRec, operation: 'soft_delete', mutationId: genMutationId(), userId: userIdRef.current })
          .then((snap) => {
            if (!snap) return; // snapshot must succeed; do not soft delete
            base44.entities.SavedKnowledge.update(id, { deleted_at: Date.now(), deleted_by: userIdRef.current })
              .then(() => setState((s) => ({ ...s, savedKnowledge: s.savedKnowledge.filter((k) => k.id !== id) })))
              .catch((e) => console.error('Knowledge delete failed:', e));
          })
          .catch((e) => console.error('Knowledge snapshot failed:', e));
      },
      reviewKnowledge: (id, { recallText = '' } = { recallText: '' }) => {
        const patch = { last_reviewed_at: Date.now(), recall_text: recallText || '', revealed: false };
        const beforeRec = stateRef.current.savedKnowledge.find((k) => k.id === id);
        return captureBefore({ entityType: 'SavedKnowledge', record: beforeRec, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.SavedKnowledge.update(id, patch))
          .then((rec) => { setState((s) => ({ ...s, savedKnowledge: s.savedKnowledge.map((k) => k.id === id ? mapKnowledge(rec) : k) })); return true; })
          .catch((e) => { console.error('Review save failed:', e); return null; });
      },
      revealKnowledge: (id) => {
        base44.entities.SavedKnowledge.update(id, { revealed: true })
          .then((rec) => { setState((s) => ({ ...s, savedKnowledge: s.savedKnowledge.map((k) => k.id === id ? mapKnowledge(rec) : k) })); })
          .catch((e) => console.error('Reveal failed:', e));
      },
      correctKnowledge: (id, { correction = '', revisedConfidence = '', revisedConclusion = '' } = { correction: '', revisedConfidence: '', revisedConclusion: '' }) => {
        const k = stateRef.current.savedKnowledge.find((x) => x.id === id);
        if (!k) return Promise.resolve(null);
        const version = { conclusion: k.conclusion, interpretation: k.interpretation, evidence_refs: k.evidence_refs || [], interpretive_confidence: k.interpretive_confidence, ts: Date.now() };
        const patch = {
          correction: correction || '',
          revised_confidence: revisedConfidence,
          interpretive_confidence: revisedConfidence || k.interpretive_confidence,
          conclusion: revisedConclusion || k.conclusion,
          corrected_at: Date.now(),
          revealed: false,
          versions: [...(k.versions || []), version],
        };
        return captureBefore({ entityType: 'SavedKnowledge', record: k, operation: 'update', mutationId: genMutationId(), userId: userIdRef.current })
          .catch(() => null)
          .then(() => base44.entities.SavedKnowledge.update(id, patch))
          .then((rec) => { setState((s) => ({ ...s, savedKnowledge: s.savedKnowledge.map((x) => x.id === id ? mapKnowledge(rec) : x) })); track('saved_knowledge_corrected', { ref: k.origin_ref }); return true; })
          .catch((e) => { console.error('Correction save failed:', e); return null; });
      },
      requestKnowledgeReview: (id) => setState((s) => ({ ...s, knowledgeReviewId: id })),
      clearKnowledgeReview: () => setState((s) => ({ ...s, knowledgeReviewId: null })),
      focusConclude: () => { setInsightsOpen(true); setInspectorTab('conclude'); },
      dismissKnowledgeHandoff: () => setKnowledgeHandoff(false),
      checkCreate: (resource) => {
        const s = stateRef.current;
        const count = resource === RESOURCES.PERSONAL_PRECEPT ? s.personal.length
          : resource === RESOURCES.SAVED_TRAIL ? s.savedTrails.length
          : resource === RESOURCES.PERSONAL_SUBJECT ? s.personalSubjects.length : 0;
        const allowed = canCreate(planRef.current, resource, count);
        if (!allowed) setUpgradePrompt({ resource, limit: getLimit(planRef.current, resource), count, plan: planRef.current });
        return { allowed, limit: getLimit(planRef.current, resource), count, plan: planRef.current, resource };
      },
      dismissUpgradePrompt: () => setUpgradePrompt(null),
    };
  }, []);

  return (
    <StudyContext.Provider value={{ state, actions, insightsOpen, setInsightsOpen, inspectorTab, setInspectorTab, knowledgeHandoff, dismissKnowledgeHandoff: actions.dismissKnowledgeHandoff, hydrating, personalSubjects: state.personalSubjects, createPersonalSubject: actions.createPersonalSubject, renamePersonalSubject: actions.renamePersonalSubject, setArchivedPersonalSubject: actions.setArchivedPersonalSubject, deletePersonalSubject: actions.deletePersonalSubject, upgradePrompt, dismissUpgradePrompt: actions.dismissUpgradePrompt, checkCreate: actions.checkCreate, plan }}>
      {children}
    </StudyContext.Provider>
  );
}

export const useStudy = () => useContext(StudyContext);