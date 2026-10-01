import React, { useState, useEffect } from 'react';
import { BookmarkPlus, Check, ChevronDown, Pencil, Trash2, AlertTriangle, Plus } from 'lucide-react';
import { useStudy } from '@/lib/StudyContext';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import DeleteSavedStudyDialog from '@/components/reader/DeleteSavedStudyDialog';
import RenameSavedStudyDialog from '@/components/reader/RenameSavedStudyDialog';
import { RESOURCES } from '@/lib/planPolicy';

// Split-button Save control: main "Save Study" opens an explicit save form
// that names exactly which active study is being saved; the caret opens a
// management menu (Rename / Delete) that operates on the SavedTrail id
// associated with the Active Study — never inferred from title alone.
export default function SaveStudyControl() {
  const { state, actions } = useStudy();
  const [saveOpen, setSaveOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const t = state.trail;
  const activeRef = t?.steps[t.cursor]?.ref || t?.origin || null;
  const savedTrail = t?.savedTrailId ? (state.savedTrails || []).find((s) => s.id === t.savedTrailId) : null;
  const isSaved = !!savedTrail;

  const r = state.reading;
  const v = state.selected;
  const readerRef = r?.book ? (v ? `${r.book} ${r.chapter}:${v}` : `${r.book} ${r.chapter}`) : null;
  const mismatch = readerRef && activeRef && readerRef !== activeRef;

  useEffect(() => {
    if (!t) { setSaveOpen(false); setRenaming(false); setDeleting(false); }
  }, [t]);

  if (!t) return null;

  const submit = async () => {
    if (!title.trim() || saving) return;
    const cap = actions.checkCreate(RESOURCES.SAVED_TRAIL);
    if (!cap.allowed) return;
    setSaving(true);
    const rec = await actions.saveTrail(title);
    setSaving(false);
    if (!rec) return;
    setTitle('');
    setSaveOpen(false);
  };

  const startHere = () => {
    if (readerRef) actions.startStudy(readerRef, { cause: 'reader-start' });
    setSaveOpen(false);
  };

  return (
    <>
      <div className="flex items-stretch">
        <Popover open={saveOpen} onOpenChange={setSaveOpen}>
          <PopoverTrigger asChild>
            <button className="h-10 px-3 rounded-l-lg border border-hairline border-r-0 text-sm flex items-center gap-1.5 hover:bg-surface-hover">
              <BookmarkPlus className="w-4 h-4" /> Save Study
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 bg-surface border-hairline text-ink p-4 space-y-3">
            <div className="text-[13px]">
              <div className="text-[11px] uppercase tracking-[0.16em] text-ink-muted">Saving active study</div>
              <div className="font-display text-gold mt-0.5">{t.origin}</div>
            </div>
            {mismatch && (
              <div className="text-[12px] rounded-lg border border-ember/30 bg-ember/5 px-3 py-2 space-y-2">
                <div className="flex items-start gap-1.5 text-ink">
                  <AlertTriangle className="w-3.5 h-3.5 text-ember mt-0.5 shrink-0" />
                  <span>You are viewing <span className="font-medium">{readerRef}</span>, but your active study is <span className="text-gold">{t.origin}</span>. Saving will save the active study, not the passage currently on screen.</span>
                </div>
                <button onClick={startHere} className="h-7 px-2.5 rounded-md bg-gold text-canvas text-xs font-semibold inline-flex items-center gap-1 hover:bg-gold/90">
                  <Plus className="w-3 h-3" /> Start New Study Here
                </button>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') setSaveOpen(false); }}
                placeholder="Study title"
                aria-label="Saved study title"
                className="h-9 flex-1 px-2.5 rounded-lg bg-canvas border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold"
              />
              <button onClick={submit} disabled={saving || !title.trim()}
                className="h-9 px-3 rounded-lg bg-gold text-canvas text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none">
                {saving ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />} Save
              </button>
            </div>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label="Saved study management" className="h-10 w-9 rounded-r-lg border border-hairline flex items-center justify-center hover:bg-surface-hover">
              <ChevronDown className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-surface border-hairline text-ink w-56">
            {isSaved ? (
              <>
                <DropdownMenuLabel className="text-ink-muted text-[11px] uppercase tracking-wider truncate">Saved: {savedTrail.title}</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => setRenaming(true)} className="flex items-center gap-2 cursor-pointer">
                  <Pencil className="w-4 h-4" /> Rename Saved Study
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDeleting(true)} className="flex items-center gap-2 cursor-pointer text-ember focus:text-ember">
                  <Trash2 className="w-4 h-4" /> Delete Saved Study
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuLabel className="text-ink-muted text-[11px] uppercase tracking-wider">No saved copy yet — use Save Study.</DropdownMenuLabel>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {renaming && (
        <RenameSavedStudyDialog savedTrail={savedTrail} onClose={() => setRenaming(false)} onRename={actions.renameSavedTrail} />
      )}
      {deleting && (
        <DeleteSavedStudyDialog savedTrail={savedTrail} activeRef={activeRef} onClose={() => setDeleting(false)} onDelete={actions.deleteSavedTrail} />
      )}
    </>
  );
}