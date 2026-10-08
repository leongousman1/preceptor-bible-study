import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { BOOKS } from '@/lib/bible';

// Flatten the approved corpus into a sequential chapter index for assignment.
const CORPUS = (() => {
  const arr = [];
  let idx = 0;
  for (const b of BOOKS) {
    for (let c = 1; c <= Number(b.chapters); c++) {
      arr.push({ book: b.name, chapter: c, index: idx++ });
    }
  }
  return arr;
})();
export const TOTAL_CHAPTERS = CORPUS.length;

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const deriveAssignment = (cursor, target) => {
  const refs = [];
  for (let i = 0; i < target; i++) {
    const entry = CORPUS[cursor + i];
    if (!entry) break;
    refs.push(`${entry.book} ${entry.chapter}`);
  }
  const nextCursor = cursor + refs.length;
  return { refs, nextCursor };
};

const parseChapterRef = (ref) => {
  const m = ref.match(/^(.+?)\s+(\d+)$/);
  if (!m) return null;
  return { book: m[1], chapter: Number(m[2]) };
};

const ReadingPlanContext = createContext(null);

export function ReadingPlanProvider({ children }) {
  const { user } = useAuth();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const planIdRef = useRef(null);

  // Single load + day rollover (one instance app-wide via context).
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setPlan(null);
      setLoading(false);
      planIdRef.current = null;
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const list = await base44.entities.ReadingPlan.list();
        if (cancelled) return;
        let p = list[0];
        if (p && p.last_active_date !== todayStr()) {
          const { refs, nextCursor } = deriveAssignment(p.assignment_cursor ?? 0, p.daily_target ?? 4);
          p = await base44.entities.ReadingPlan.update(p.id, {
            today_assigned: refs,
            today_completed: [],
            last_active_date: todayStr(),
            assignment_cursor: nextCursor,
          });
        }
        if (cancelled) return;
        planIdRef.current = p?.id || null;
        setPlan(p);
      } catch (e) {
        console.error('ReadingPlan load failed:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const activate = useCallback(async ({ dailyTarget = 4 } = {}) => {
    const start = Date.now();
    const { refs, nextCursor } = deriveAssignment(0, dailyTarget);
    const rec = await base44.entities.ReadingPlan.create({
      start_date: start,
      daily_target: dailyTarget,
      current_book: CORPUS[0].book,
      current_chapter: CORPUS[0].chapter,
      current_verse: 1,
      today_assigned: refs,
      today_completed: [],
      last_active_date: todayStr(),
      completed_chapters_count: 0,
      assignment_cursor: nextCursor,
      status: 'active',
    });
    planIdRef.current = rec.id;
    setPlan(rec);
    return rec;
  }, []);

  const updatePlan = useCallback((patch) => {
    const id = planIdRef.current;
    if (!id) return Promise.resolve(null);
    return base44.entities.ReadingPlan.update(id, patch).then((rec) => {
      setPlan(rec);
      return rec;
    }).catch((e) => { console.error('ReadingPlan update failed:', e); return null; });
  }, []);

  // Trail-safe: writes only to ReadingPlan, never to Study Trail.
  const savePosition = useCallback((book, chapter, verse) => {
    updatePlan({ current_book: book, current_chapter: chapter, current_verse: verse || 1 });
  }, [updatePlan]);

  const markComplete = useCallback((ref) => {
    setPlan((prev) => {
      if (!prev) return prev;
      if ((prev.today_completed || []).includes(ref)) return prev;
      const completed = [...(prev.today_completed || []), ref];
      const allDone = completed.length >= (prev.today_assigned || []).length && (prev.today_assigned || []).length > 0;
      const patch = {
        today_completed: completed,
        completed_chapters_count: (prev.completed_chapters_count || 0) + 1,
        status: allDone ? 'completed' : 'active',
      };
      const id = planIdRef.current;
      if (id) base44.entities.ReadingPlan.update(id, patch).then(setPlan).catch((e) => console.error('ReadingPlan mark failed:', e));
      return { ...prev, ...patch };
    });
  }, []);

  const startNextDay = useCallback(() => {
    setPlan((prev) => {
      if (!prev) return prev;
      const { refs, nextCursor } = deriveAssignment(prev.assignment_cursor ?? 0, prev.daily_target ?? 4);
      const patch = { today_assigned: refs, today_completed: [], last_active_date: todayStr(), assignment_cursor: nextCursor, status: 'active' };
      const id = planIdRef.current;
      if (id) base44.entities.ReadingPlan.update(id, patch).then(setPlan).catch((e) => console.error('ReadingPlan next-day failed:', e));
      return { ...prev, ...patch };
    });
  }, []);

  const value = {
    plan, loading, totalChapters: TOTAL_CHAPTERS,
    activate, savePosition, markComplete, startNextDay, parseChapterRef,
  };

  // createElement avoids JSX so this file can remain .js (no parser change needed).
  return React.createElement(ReadingPlanContext.Provider, { value }, children);
}

export const useReadingPlan = () => useContext(ReadingPlanContext);