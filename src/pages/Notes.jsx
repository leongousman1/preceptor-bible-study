import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, NotebookPen, Trash2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStudy } from '@/lib/StudyContext';
import { parseReference } from '@/lib/bible';
import PageShell from '@/components/PageShell';
import EmptyHint from '@/components/inspector/EmptyHint';
import { Card, tabClass } from '@/components/ui/study';
import KnowledgeList from '@/components/knowledge/KnowledgeList';

function Row({ refStr, sub, onOpen, onRemove, removeLabel }) {
  return (
    <div className="bg-surface p-4 flex items-start gap-3">
      <button onClick={onOpen} className="flex-1 text-left min-h-11">
        <div className="font-display text-gold">{refStr}</div>
        {sub && <div className="text-sm text-ink-muted mt-1 line-clamp-2 font-body">{sub}</div>}
      </button>
      <button onClick={onRemove} aria-label={removeLabel} className="w-11 h-11 rounded-lg flex items-center justify-center text-ink-muted hover:text-ember hover:bg-surface-hover"><Trash2 className="w-4 h-4" /></button>
    </div>
  );
}

export default function Notes() {
  const { state, actions, setInspectorTab } = useStudy();
  const navigate = useNavigate();
  const notes = Object.values(state.notes).sort((a, b) => b.updated - a.updated);
  const marks = Object.values(state.bookmarks).sort((a, b) => b.created - a.created);
  const open = (ref, tab) => { const r = parseReference(ref); actions.goToChapter(r.book, r.chapter, r.verse); setInspectorTab(tab); navigate('/'); };

  return (
    <PageShell eyebrow="Personal study" title="Notes & Bookmarks" intro="Private to you, saved to your account.">
      <Tabs defaultValue="notes">
        <TabsList className="h-11 p-1 bg-surface border border-hairline mb-5">
          <TabsTrigger value="notes" className={tabClass}>My notes ({notes.length})</TabsTrigger>
          <TabsTrigger value="bookmarks" className={tabClass}>Bookmarks ({marks.length})</TabsTrigger>
          <TabsTrigger value="conclusions" className={tabClass}>Conclusions ({(state.savedKnowledge || []).length})</TabsTrigger>
        </TabsList>
        <TabsContent value="notes">
          {notes.length === 0 ? <EmptyHint icon={NotebookPen} title="No notes yet">Select a verse and open the Notes tab to write one.</EmptyHint> : (
            <Card className="divide-y divide-hairline overflow-hidden">
              {notes.map((n) => <Row key={n.ref} refStr={n.ref} sub={n.text} onOpen={() => open(n.ref, 'notes')} onRemove={() => actions.deleteNote(n.ref)} removeLabel="Delete note" />)}
            </Card>
          )}
        </TabsContent>
        <TabsContent value="bookmarks">
          {marks.length === 0 ? <EmptyHint icon={Bookmark} title="No saved verses">Use Save on any selected verse to bookmark it.</EmptyHint> : (
            <Card className="divide-y divide-hairline overflow-hidden">
              {marks.map((b) => <Row key={b.ref} refStr={b.ref} sub={`Saved ${new Date(b.created).toLocaleDateString()}`} onOpen={() => open(b.ref, 'precepts')} onRemove={() => actions.toggleBookmark(b.ref)} removeLabel="Remove bookmark" />)}
            </Card>
          )}
        </TabsContent>
        <TabsContent value="conclusions">
          <KnowledgeList />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}