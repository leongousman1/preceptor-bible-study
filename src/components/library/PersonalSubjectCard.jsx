import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Play, Pencil, Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { Card, SectionLabel, GoldButton, OutlineButton } from '@/components/ui/study';
import PreceptItem from '@/components/inspector/PreceptItem';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

// One user-owned Personal Subject card. Shows its attached personal precepts
// (personal_subject_id === subject.id) and supports open / rename / archive /
// soft-delete. Deleting never cascade-deletes precepts — they simply lose the
// subject label until/unless the subject is restored (ids stay stable).
export default function PersonalSubjectCard({ subject, open, onToggle }) {
  const { state, actions, renamePersonalSubject, setArchivedPersonalSubject, deletePersonalSubject } = useStudy();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(subject.title);
  const archived = subject.status === 'archived';
  const attached = (state.personal || []).filter((p) => p.personal_subject_id === subject.id);

  const saveRename = () => { if (draft.trim() && draft.trim() !== subject.title) renamePersonalSubject(subject.id, draft); setEditing(false); };

  return (
    <Card className={open ? 'border-gold/50' : ''}>
      <button onClick={() => onToggle()} className="w-full text-left p-5 flex items-start gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl text-ink">{subject.title}</h2>
            <span className="border border-ember/50 text-ember text-[11px] uppercase tracking-wider px-1.5 py-0.5 rounded">Personal</span>
            {archived && <span className="text-[11px] uppercase tracking-wider text-ink-muted">Archived</span>}
          </div>
          <div className="text-sm text-ink-muted mt-1">
            {subject.anchor_ref ? <>Anchor · <span className="text-gold">{subject.anchor_ref}</span> · </> : null}
            {attached.length} precept{attached.length === 1 ? '' : 's'}
          </div>
        </div>
        <ChevronDown className={`w-5 h-5 text-ink-muted mt-1 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-hairline pt-4">
          {subject.description && <p className="font-body text-ink leading-relaxed">{subject.description}</p>}

          {attached.length > 0 ? (
            <div className="space-y-3">
              <SectionLabel>Attached personal precepts</SectionLabel>
              {attached.map((p) => <PreceptItem key={p.id} p={p} dir="out" fromRef={p.source_ref} />)}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">No personal precepts attached yet. Assign this subject while creating or editing a personal precept.</p>
          )}

          <div className="flex flex-wrap gap-2">
            {subject.anchor_ref && (
              <GoldButton onClick={() => { actions.startStudy(subject.anchor_ref, { cause: 'personal-subject-anchor' }); navigate('/'); }}>
                <Play className="w-4 h-4" /> Begin study from anchor
              </GoldButton>
            )}
            <OutlineButton onClick={() => { setEditing(true); setDraft(subject.title); }}><Pencil className="w-4 h-4" /> Rename</OutlineButton>
            <OutlineButton onClick={() => setArchivedPersonalSubject(subject.id, !archived)}>
              {archived ? <><ArchiveRestore className="w-4 h-4" /> Unarchive</> : <><Archive className="w-4 h-4" /> Archive</>}
            </OutlineButton>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="h-11 px-4 rounded-lg border border-ember/40 text-ember text-sm inline-flex items-center gap-2 hover:bg-ember/5"><Trash2 className="w-4 h-4" /> Delete</button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-surface border-hairline text-ink">
                <AlertDialogHeader>
                  <AlertDialogTitle className="font-display">Delete “{subject.title}”?</AlertDialogTitle>
                  <AlertDialogDescription className="text-ink-muted">
                    The subject is removed from your library. Attached precepts are kept and simply show no subject label. This can be undone via recovery (the subject id stays stable).
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel asChild><button className="h-10 px-4 rounded-lg border border-hairline text-sm text-ink-muted">Cancel</button></AlertDialogCancel>
                  <AlertDialogAction asChild><button onClick={() => deletePersonalSubject(subject.id)} className="h-10 px-4 rounded-lg bg-ember text-canvas text-sm font-semibold">Delete subject</button></AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          {editing && (
            <div className="flex items-center gap-2">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} className="h-10 flex-1 px-3 rounded-lg bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-gold" aria-label="Rename personal subject" />
              <button onClick={saveRename} className="h-10 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold">Save</button>
              <button onClick={() => setEditing(false)} className="h-10 px-3 rounded-lg border border-hairline text-sm text-ink-muted">Cancel</button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}