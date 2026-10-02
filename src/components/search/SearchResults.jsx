import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { parseReference, formatRef, verseRef, startVerseRef } from '@/lib/bible';
import { useStudy } from '@/lib/StudyContext';
import { useCurated, useAllPrecepts } from '@/lib/useCurated';
import { useChapter } from '@/lib/useChapter';
import { useTopics } from '@/lib/useWorldview';
import ResultGroup, { ResultRow } from '@/components/search/ResultGroup';
import { track } from '@/lib/telemetry';

// Normalize for saved-trail matching: lowercase, separators→spaces, collapse, trim.
const normSearch = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const HIGHLIGHT_MEANING = {
  green: 'Keys',
  blue: 'Law',
  yellow: 'Elect / Chosen',
  pink: 'New Covenant',
  purple: 'Prophecy',
  orange: 'Promise',
  red: 'Judgment',
};

const ICON_MEANING = {
  KEY_ANCHOR: 'Key / Anchor',
  FINE_WINE: 'Fine Wine',
  REBUTTAL_CUT: 'Rebuttal / Cut',
  PRIORITY_VERSE: 'Priority Verse',
  SOMBER_WARNING: 'Somber / Warning',
  OPEN_QUESTION: 'Open Question',
};

function ChapterReferencePicker({ refValue, onOpen }) {
  const { data } = useChapter(refValue.book, refValue.chapter);
  const [verse, setVerse] = useState(1);
  const count = data?.verses?.length || 1;

  useEffect(() => {
    if (verse > count) setVerse(1);
  }, [count, verse]);

  return (
    <div className="px-4 py-3">
      <div className="font-display text-lg text-gold mb-2">{formatRef(refValue)}</div>
      <p className="text-xs text-ink-muted mb-2">Choose a verse before opening the chapter.</p>
      <div className="flex items-center gap-2">
        <select
          value={verse}
          onChange={(e) => setVerse(Number(e.target.value))}
          aria-label={`Verse in ${formatRef(refValue)}`}
          className="h-10 flex-1 rounded-lg border border-hairline bg-canvas px-3 text-sm text-ink"
        >
          {Array.from({ length: count }, (_, i) => i + 1).map((v) => (
            <option key={v} value={v}>Verse {v}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onOpen(verse)}
          className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold"
        >
          Open verse
        </button>
      </div>
    </div>
  );
}

export default function SearchResults({ query, onPick }) {
  const navigate = useNavigate();
  const { state, actions } = useStudy();
  const { subjects, chains, isLoading: curatedLoading } = useCurated();
  const precepts = useAllPrecepts();
  const { items: wvTopics } = useTopics();
  const topicById = useMemo(() => Object.fromEntries(wvTopics.map((t) => [t.id, t])), [wvTopics]);
  const { book, chapter } = state.reading;
  const { data } = useChapter(book, chapter);
  const q = query.trim();
  const ql = q.toLowerCase();
  const go = (fn, path = '/', meta = {}) => { if (meta.type) track('search_result_selected', { result_type: meta.type, ref: meta.ref ?? null, subject_id: meta.subject_id ?? null }); fn(); navigate(path); onPick?.(); };

  useEffect(() => {
    const total = (ref ? 1 : 0) + subj.length + prec.length + chainRes.length + savedTrails.length + knowledge.length + notes.length + verses.length + topicMatches.length + markedScripture.length;
    track('search_performed', { result_count: total });
  }, []);

  const ref = parseReference(q);
  const refStr = ref?.verse ? verseRef(ref.book, ref.chapter, ref.verse) : null;
  const subj = q.length > 1 ? subjects.filter((s) => [s.title, ...(s.aliases || []), s.overview, s.anchor_ref].some((t) => t?.toLowerCase().includes(ql))) : [];
  const prec = q.length > 1 ? precepts.filter((p) => [p.source_ref, p.target_ref, p.title, p.explanation, p.claim, p.justification].some((t) => t?.toLowerCase().includes(ql))).slice(0, 6) : [];
  const subjectById = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const chainRes = q.length > 1 ? chains.filter((c) => [c.title, c.summary, c.anchor_ref].some((t) => t?.toLowerCase().includes(ql))).slice(0, 6) : [];
  const topicMatches = q.length > 1 ? wvTopics.filter((t) => [t.title, t.question, t.intro].some((f) => f?.toLowerCase().includes(ql))).slice(0, 6) : [];
  const savedTrails = q.length > 1 ? (() => {
    const tokens = normSearch(q).split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    return (state.savedTrails || []).filter((st) => {
      const subjTitle = subjectById[st.subject_id]?.title || '';
      const wvTitle = topicById[st.origin_worldview_topic_id]?.title || '';
      const refs = [st.origin, st.current_ref, ...(st.steps || []).map((s) => s.ref)];
      const hay = normSearch([st.title, subjTitle, wvTitle, ...refs].join(' '));
      return tokens.every((tk) => hay.includes(tk));
    }).slice(0, 6);
  })() : [];
  const knowledge = q.length > 1 ? (() => {
    const tokens = normSearch(q).split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    return (state.savedKnowledge || []).filter((k) => {
      const hay = normSearch([k.title, k.conclusion, k.origin_ref, ...(k.evidence_refs || [])].join(' '));
      return tokens.every((tk) => hay.includes(tk));
    }).slice(0, 6);
  })() : [];
  const notes = q.length > 1 ? Object.values(state.notes).filter((n) => n.text.toLowerCase().includes(ql)).slice(0, 6) : [];
  const verses = q.length > 2 ? (data?.verses || []).filter((v) => v.text.toLowerCase().includes(ql)).slice(0, 6) : [];

  const markedScripture = q.length > 1 ? (() => {
    const byRef = new Map();
    const ensure = (ref) => {
      if (!ref) return null;
      if (!byRef.has(ref)) byRef.set(ref, { ref, terms: [ref], labels: [] });
      return byRef.get(ref);
    };
    const push = (rec, term, label) => {
      if (!rec) return;
      if (term) rec.terms.push(term);
      if (label && !rec.labels.includes(label)) rec.labels.push(label);
    };

    Object.values(state.highlights || {}).forEach((h) => {
      const rec = ensure(h.ref);
      const meaning = HIGHLIGHT_MEANING[h.color] || h.color;
      push(rec, meaning, `Highlight: ${meaning}`);
      push(rec, h.selected_text, h.selected_text ? 'Phrase highlight' : null);
    });

    Object.values(state.underlines || {}).forEach((u) => {
      const rec = ensure(u.ref);
      push(rec, u.selected_text, 'Trigger underline');
      push(rec, 'trigger underline', null);
    });

    Object.values(state.icons || {}).forEach((i) => {
      const rec = ensure(i.ref);
      const meaning = ICON_MEANING[i.icon_type] || i.icon_type;
      push(rec, meaning, `Icon: ${meaning}`);
    });

    Object.values(state.notes || {}).forEach((n) => {
      const rec = byRef.get(n.ref);
      if (rec) push(rec, n.text, 'Note');
    });
    Object.values(state.bookmarks || {}).forEach((b) => {
      const rec = byRef.get(b.ref);
      if (rec) push(rec, 'bookmark', 'Bookmark');
    });
    (state.personal || []).forEach((p) => {
      [p.source_ref, p.target_ref].forEach((r) => {
        const rec = byRef.get(r);
        if (rec) push(rec, 'precept connection', 'Precept');
      });
    });

    const tokens = normSearch(q).split(/\s+/).filter(Boolean);
    return [...byRef.values()]
      .filter((rec) => {
        const hay = normSearch(rec.terms.join(' '));
        return tokens.every((tk) => hay.includes(tk));
      })
      .slice(0, 8);
  })() : [];

  const nothing = !ref && !subj.length && !prec.length && !chainRes.length && !savedTrails.length && !knowledge.length && !notes.length && !verses.length && !topicMatches.length && !markedScripture.length;

  return (
    <div className="py-2">
      {ref && (
        <ResultGroup label="Scripture reference">
          {refStr ? (
            <div className="px-4 py-2">
              <div className="font-display text-lg text-gold mb-2">{formatRef(ref)}</div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => go(() => actions.goToChapter(ref.book, ref.chapter, ref.verse || 1, { mode: 'general' }), '/', { type: 'scripture', ref: refStr })} className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold">
                  Open verse
                </button>
                {state.trail && (
                  <button onClick={() => go(() => actions.continueTo(refStr, 'search'), '/', { type: 'scripture', ref: refStr })} className="h-10 px-3 rounded-lg border border-hairline hover:bg-surface-hover text-sm">
                    Continue current study
                  </button>
                )}
                <button onClick={() => go(() => actions.startStudy(refStr, { cause: 'search' }), '/', { type: 'scripture', ref: refStr })} className="h-10 px-3 rounded-lg border border-hairline hover:bg-surface-hover text-sm">
                  Start new study here
                </button>
              </div>
            </div>
          ) : (
            <ChapterReferencePicker
              refValue={ref}
              onOpen={(verse) => go(
                () => actions.goToChapter(ref.book, ref.chapter, verse, { mode: 'general' }),
                '/',
                { type: 'scripture', ref: verseRef(ref.book, ref.chapter, verse) }
              )}
            />
          )}
        </ResultGroup>
      )}
      {topicMatches.length > 0 && (
        <ResultGroup label="Big Questions">
          {topicMatches.map((t) => <ResultRow key={t.id} title={t.title} meta={t.question || 'Big Question'} onClick={() => go(() => {}, `/worldview/${t.slug}`, { type: 'worldview-topic' })} />)}
        </ResultGroup>
      )}
      {subj.length > 0 && (
        <ResultGroup label="Subjects">
          {subj.map((s) => <ResultRow key={s.id} title={s.title} meta={`Anchor · ${s.anchor_ref}`} onClick={() => go(() => {}, `/library?s=${s.slug}`, { type: 'subject', subject_id: s.id })} />)}
        </ResultGroup>
      )}
      {chainRes.length > 0 && (
        <ResultGroup label="Chains">
          {chainRes.map((c) => {
            const owner = subjectById[c.subject_id];
            const meta = owner ? owner.title : (c.anchor_ref ? `Anchor · ${c.anchor_ref}` : 'Curated chain');
            const onClick = owner
              ? () => go(() => {}, `/library?s=${owner.slug}`, { type: 'subject', subject_id: owner.id })
              : () => go(() => actions.startStudy(c.anchor_ref, { subjectId: c.subject_id, chainId: c.id, cause: 'chain-anchor' }), '/', { type: 'subject', subject_id: c.subject_id, ref: c.anchor_ref });
            return <ResultRow key={c.id} title={c.title} meta={meta} onClick={onClick} />;
          })}
        </ResultGroup>
      )}
      {savedTrails.length > 0 && (
        <ResultGroup label="Saved trails">
          {savedTrails.map((st) => {
            const subjTitle = subjectById[st.subject_id]?.title;
            const wvTitle = topicById[st.origin_worldview_topic_id]?.title;
            const meta = wvTitle ? `Big Question · ${wvTitle}` : (subjTitle ? `Saved trail · ${subjTitle}` : 'Saved trail');
            return <ResultRow key={st.id} title={st.title} meta={meta} onClick={() => go(() => actions.reopenSavedTrail(st), '/', { type: 'saved-trail', ref: st.origin, subject_id: st.subject_id })} />;
          })}
        </ResultGroup>
      )}
      {knowledge.length > 0 && (
        <ResultGroup label="Saved knowledge">
          {knowledge.map((k) => (
            <ResultRow key={k.id} title={k.title} meta={`${k.interpretive_confidence} · ${k.origin_ref}`} onClick={() => go(() => actions.requestKnowledgeReview(k.id), '/notes', { type: 'saved-knowledge', ref: k.origin_ref })} />
          ))}
        </ResultGroup>
      )}
      {prec.length > 0 && (
        <ResultGroup label="Precepts">
          {prec.map((p) => (
            <ResultRow key={p.id} title={`${p.source_ref} → ${p.target_ref}`} meta={p.provenance === 'personal' ? 'Personal precept' : 'Curated precept'}
              onClick={() => { const r = parseReference(startVerseRef(p.source_ref)); go(() => actions.goToChapter(r.book, r.chapter, r.verse, { mode: 'general' }), '/', { type: 'precept', ref: p.source_ref }); }} />
          ))}
        </ResultGroup>
      )}
      {verses.length > 0 && (
        <ResultGroup label={`In ${book} ${chapter}`}>
          {verses.map((v) => <ResultRow key={v.verse} title={`${book} ${chapter}:${v.verse}`} meta={v.text} onClick={() => go(() => actions.goToChapter(book, chapter, v.verse, { mode: 'general' }), '/', { type: 'verse', ref: verseRef(book, chapter, v.verse) })} />)}
        </ResultGroup>
      )}
      {notes.length > 0 && (
        <ResultGroup label="My notes">
          {notes.map((n) => { const r = parseReference(n.ref); return <ResultRow key={n.ref} title={n.ref} meta={n.text} onClick={() => go(() => actions.goToChapter(r.book, r.chapter, r.verse, { mode: 'general' }), '/', { type: 'note', ref: n.ref })} />; })}
        </ResultGroup>
      )}
      {markedScripture.length > 0 && (
        <ResultGroup label="Marked Scripture">
          {markedScripture.map((m) => {
            const r = parseReference(m.ref);
            return (
              <ResultRow
                key={m.ref}
                title={m.ref}
                meta={m.labels.join(' · ')}
                onClick={() => go(() => actions.goToChapter(r.book, r.chapter, r.verse, { mode: 'general' }), '/', { type: 'marked-scripture', ref: m.ref })}
              />
            );
          })}
        </ResultGroup>
      )}
      {nothing && (
        curatedLoading
          ? <p className="px-4 py-3 text-sm text-ink-muted">Searching curated content…</p>
          : <p className="px-4 py-3 text-sm text-ink-muted">No matches. Try a reference like “John 1:1”, a subject, or a phrase.</p>
      )}
    </div>
  );
}