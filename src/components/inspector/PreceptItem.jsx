import React from 'react';
import { ArrowRight, ShieldCheck, User } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { useCurated } from '@/lib/useCurated';
import { startVerseRef } from '@/lib/bible';
import DeletePreceptButton from '@/components/inspector/DeletePreceptButton';
import EditPreceptDialog from '@/components/inspector/EditPreceptDialog';

const STATUS_LABEL = { candidate: 'Candidate', under_review: 'Under review', validated: 'Validated', rejected: 'Rejected', uncertain: 'Uncertain', superseded: 'Superseded', active: 'Active', retired: 'Retired' };
const RETRIEVAL_LABEL = { MEMORY: 'My memory', EXISTING_PRECEPT: 'Existing precept / backlink', SEARCH: 'Search', CROSS_REFERENCE: 'Cross-reference', SUBJECT_OR_CHAIN: 'Subject / chain', OTHER: 'Other' };

export default function PreceptItem({ p, dir, fromRef }) {
  const { state, actions } = useStudy();
  const { subjects, chains } = useCurated();
  const other = dir === 'out' ? p.target_ref : p.source_ref;
  const subject = subjects.find((s) => s.id === p.subject_id);
  // Personal subjects resolve from the user's own state (includes archived,
  // which remain resolvable by id even after archiving). A deleted subject
  // simply resolves to undefined — the precept shows no subject label.
  const personalSubject = (state.personalSubjects || []).find((s) => s.id === p.personal_subject_id);
  const subjectLabel = personalSubject ? personalSubject.title : subject?.title;
  const subjectIsPersonal = !!personalSubject;
  const chain = chains.find((c) => c.id === p.chain_id);
  const curated = p.provenance !== 'personal';

  return (
    <div className="rounded-lg border border-hairline bg-canvas p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[12px] uppercase tracking-[0.14em] text-ink-muted">{dir === 'out' ? 'Supported by' : 'Cited from'}</div>
          <div className="font-display text-lg text-gold">{other}</div>
        </div>
        <span className={`text-[12px] uppercase tracking-wider px-2 py-1 rounded-md flex items-center gap-1 ${curated ? 'bg-gold-muted text-gold' : 'border border-ember/50 text-ember'}`}>
          {curated ? <ShieldCheck className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />} {curated ? 'Curated' : 'Personal'}
        </span>
      </div>
      {(subjectLabel || chain) && (
        <div className="text-xs text-ink-muted mt-1 flex items-center gap-1.5 flex-wrap">
          {subjectLabel && (
            <span className={subjectIsPersonal ? 'border border-ember/40 text-ember px-1.5 py-0.5 rounded' : ''}>{subjectLabel}{subjectIsPersonal ? ' · personal' : ''}</span>
          )}
          {chain && <span>{chain.title}</span>}
        </div>
      )}
      {!curated && p.status && <div className="text-xs text-ink-muted mt-1">Status: <span className={p.status === 'validated' ? 'text-gold' : ''}>{STATUS_LABEL[p.status] || p.status}</span>{p.status === 'candidate' && <span className="text-ink-muted"> · not validated</span>}</div>}
      {!curated && (p.evidentiary_role || p.target_contribution || p.retrieval_origin || p.trigger || p.title) && (
        <div className="mt-2 space-y-1 text-xs text-ink-muted">
          {p.title && <div className="text-ink font-medium">{p.title}</div>}
          {p.evidentiary_role && <div><span className="text-ink">Relationship:</span> {p.evidentiary_role}</div>}
          {p.target_contribution && <div><span className="text-ink">Target contribution:</span> {p.target_contribution}</div>}
          {p.retrieval_origin && <div><span className="text-ink">Retrieval:</span> {RETRIEVAL_LABEL[p.retrieval_origin] || p.retrieval_origin}</div>}
          {p.trigger && <div><span className="text-ink">Trigger:</span> {p.trigger}</div>}
        </div>
      )}
      {p.explanation && <p className="font-body text-sm text-ink mt-2 leading-relaxed">{p.explanation}</p>}
      <div className="flex gap-2 mt-3">
        <button onClick={() => actions.followPrecept(fromRef, startVerseRef(other), { subjectId: p.subject_id, chainId: p.chain_id })}
          className="h-10 px-4 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 hover:bg-gold/90">
          Follow <ArrowRight className="w-4 h-4" />
        </button>
        {!curated && <EditPreceptDialog precept={p} />}
        {!curated && <DeletePreceptButton id={p.id} />}
      </div>
    </div>
  );
}