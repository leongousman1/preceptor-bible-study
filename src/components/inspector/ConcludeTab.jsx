import React, { useMemo, useState } from 'react';
import { useStudy } from '@/lib/StudyContext';
import { useToast } from '@/components/ui/use-toast';

const CONFIDENCE = ['Textually Explicit', 'Strongly Supported', 'Reasonable', 'Tentative', 'Open Question'];
const FIELD = 'w-full rounded-lg bg-canvas border border-hairline px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';
const AREA = `${FIELD} py-2`;
const LABEL = 'text-[12px] uppercase tracking-[0.16em] text-ink-muted';

export default function ConcludeTab({ selRef }) {
  const { state, actions } = useStudy();
  const { toast } = useToast();
  const originDefault = selRef || state.trail?.origin || '';
  const [title, setTitle] = useState('');
  const [originRef, setOriginRef] = useState(originDefault);
  const [observation, setObservation] = useState('');
  const [interpretation, setInterpretation] = useState('');
  const [alternatives, setAlternatives] = useState('');
  const [confidence, setConfidence] = useState('Reasonable');
  const [evidenceRefs, setEvidenceRefs] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [response, setResponse] = useState('');
  const [links, setLinks] = useState({});
  const [saving, setSaving] = useState(false);

  const matchingPrecepts = useMemo(
    () => (state.personal || []).filter((p) => p.source_ref === originRef || p.target_ref === originRef),
    [state.personal, originRef]
  );

  const toggleLink = (id) => setLinks((m) => {
    if (m[id]?.selected) return { ...m, [id]: { ...m[id], selected: false } };
    const p = (state.personal || []).find((x) => x.id === id);
    return { ...m, [id]: { selected: true, state: 'candidate', sourceInterp: p?.source_interpretation || '', targetInterp: p?.target_interpretation || '' } };
  });
  const setValidated = (id, field, val) => setLinks((m) => ({ ...m, [id]: { ...m[id], state: 'validated', [field]: val } }));

  const canSave = title.trim() && originRef.trim() && observation.trim() && interpretation.trim() && conclusion.trim();

  const submit = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    const refs = evidenceRefs.split(',').map((s) => s.trim()).filter(Boolean);
    const connection_links = matchingPrecepts
      .filter((p) => links[p.id]?.selected)
      .map((p) => {
        const l = links[p.id];
        const valid = l.state === 'validated' && l.sourceInterp.trim() && l.targetInterp.trim();
        return {
          precept_id: p.id,
          source_ref: p.source_ref,
          target_ref: p.target_ref,
          state: valid ? 'validated' : 'candidate',
          source_interpretation: valid ? l.sourceInterp.trim() : '',
          target_interpretation: valid ? l.targetInterp.trim() : '',
        };
      });
    const payload = {
      title: title.trim(),
      origin_ref: originRef.trim(),
      saved_trail_id: state.trail?.savedTrailId || null,
      evidence_refs: refs,
      observation: observation.trim(),
      interpretation: interpretation.trim(),
      alternatives: alternatives.trim() || null,
      interpretive_confidence: confidence,
      conclusion: conclusion.trim(),
      response: response.trim() || null,
      connection_links,
      provenance: 'user',
    };
    const rec = await actions.saveKnowledge(payload);
    setSaving(false);
    if (rec) {
      toast({ title: 'Knowledge saved', description: payload.title });
      setTitle(''); setObservation(''); setInterpretation(''); setAlternatives(''); setEvidenceRefs(''); setConclusion(''); setResponse(''); setLinks({});
    } else {
      toast({ title: 'Save failed', description: 'Could not save knowledge.', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-ink-muted leading-relaxed">
      Capture what you observed, what you think it means, the Scripture that supports it, and your conclusion.
    </p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. The Word was God)" aria-label="Title" className={`${FIELD} h-11`} />
      <div>
        <label className={LABEL}>Origin reference</label>
        <input value={originRef} onChange={(e) => setOriginRef(e.target.value)} placeholder="John 1:1" aria-label="Origin reference" className={`${FIELD} h-11 mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Observation — what does the text actually say?</label>
        <textarea value={observation} onChange={(e) => setObservation(e.target.value)} rows={3} placeholder="What the text states, in its own terms" aria-label="Observation" className={`${AREA} mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Interpretation — what do you believe it means?</label>
        <textarea value={interpretation} onChange={(e) => setInterpretation(e.target.value)} rows={3} placeholder="Your interpretation" aria-label="Interpretation" className={`${AREA} mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Alternatives considered (optional)</label>
        <input value={alternatives} onChange={(e) => setAlternatives(e.target.value)} placeholder="Other readings weighed" aria-label="Alternatives" className={`${FIELD} h-11 mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Interpretive confidence</label>
        <select value={confidence} onChange={(e) => setConfidence(e.target.value)} aria-label="Interpretive confidence" className={`${FIELD} h-11 mt-1`}>
          {CONFIDENCE.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className={LABEL}>Evidence references (comma-separated)</label>
        <input value={evidenceRefs} onChange={(e) => setEvidenceRefs(e.target.value)} placeholder="John 1:1, John 1:14" aria-label="Evidence references" className={`${FIELD} h-11 mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Conclusion — what the study establishes</label>
        <textarea value={conclusion} onChange={(e) => setConclusion(e.target.value)} rows={3} placeholder="The synthesized conclusion" aria-label="Conclusion" className={`${AREA} mt-1`} />
      </div>
      <div>
        <label className={LABEL}>Response / Application — what you intend to believe, do, or teach</label>
        <textarea value={response} onChange={(e) => setResponse(e.target.value)} rows={2} placeholder="Application (separate from conclusion)" aria-label="Response" className={`${AREA} mt-1`} />
      </div>
      {matchingPrecepts.length > 0 && (
        <div className="rounded-lg border border-hairline p-3 space-y-2">
          <div className={LABEL}>Link personal precepts</div>
          {matchingPrecepts.map((p) => {
            const l = links[p.id];
            return (
              <div key={p.id} className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={!!l?.selected} onChange={() => toggleLink(p.id)} />
                  <span>{p.source_ref} → {p.target_ref}</span>
                </label>
                {l?.selected && (
                  <div className="pl-6 space-y-1.5">
                    {p.status && <div className="text-[11px] uppercase tracking-wider text-ink-muted">Precept status: {p.status.replace('_', ' ')}</div>}
                    <label className={`flex items-center gap-2 text-xs text-ink-muted ${p.status === 'rejected' ? 'opacity-50 pointer-events-none' : ''}`}>
                      <input type="checkbox" checked={l.state === 'validated'} disabled={p.status === 'rejected'} onChange={(e) => setLinks((m) => ({ ...m, [p.id]: { ...m[p.id], state: e.target.checked ? 'validated' : 'candidate' } }))} />
                      Validated (requires local interpretations){p.status === 'rejected' ? ' — a rejected precept cannot be linked as validated' : ''}
                    </label>
                    {l.state === 'validated' && (
                      <>
                        <input value={l.sourceInterp} onChange={(e) => setValidated(p.id, 'sourceInterp', e.target.value)} placeholder={`Local interpretation at ${p.source_ref}`} className={`${FIELD} h-9`} />
                        <input value={l.targetInterp} onChange={(e) => setValidated(p.id, 'targetInterp', e.target.value)} placeholder={`Local interpretation at ${p.target_ref}`} className={`${FIELD} h-9`} />
                      </>
                    )}
                    {l.state !== 'validated' && <span className="text-xs text-ink-muted pl-1">Marked candidate — local interpretations not recorded.</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="flex items-center gap-2">
        <button onClick={submit} disabled={!canSave || saving} className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none">{saving ? 'Saving…' : 'Save knowledge'}</button>
        <span className="text-xs text-ink-muted">Provenance: user</span>
      </div>
    </div>
  );
}