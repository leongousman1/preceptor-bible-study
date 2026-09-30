import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStudy } from '@/lib/StudyContext';
import { verseRef } from '@/lib/bible';
import { track } from '@/lib/telemetry';
import { tabClass } from '@/components/ui/study';
import SelectedVerseHeader from '@/components/inspector/SelectedVerseHeader';
import PreceptsTab from '@/components/inspector/PreceptsTab';
import S12Tab from '@/components/inspector/S12Tab';
import NotesTab from '@/components/inspector/NotesTab';
import ConcludeTab from '@/components/inspector/ConcludeTab';

export default function Inspector() {
  const { state, inspectorTab, setInspectorTab } = useStudy();
  const selRef = state.selected ? verseRef(state.reading.book, state.reading.chapter, state.selected) : null;

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      <SelectedVerseHeader selRef={selRef} />
      <Tabs value={inspectorTab} onValueChange={(v) => { setInspectorTab(v); if (v === 's12' && selRef) track('context_viewed', { ref: selRef }); }} className="flex-1 flex flex-col min-h-0">
        <TabsList className="mx-4 mt-3 h-auto md:h-11 p-1 grid grid-cols-2 md:grid-cols-4 bg-canvas border border-hairline">
          <TabsTrigger value="precepts" className={tabClass}>Precepts</TabsTrigger>
          <TabsTrigger value="s12" className={tabClass} aria-label="Biblical Context"><span className="md:hidden">Context</span><span className="hidden md:inline">Biblical Context</span></TabsTrigger>
          <TabsTrigger value="notes" className={tabClass}>Notes</TabsTrigger>
          <TabsTrigger value="conclude" className={tabClass}>Conclude</TabsTrigger>
        </TabsList>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
          <TabsContent value="precepts" className="mt-0"><PreceptsTab selRef={selRef} /></TabsContent>
          <TabsContent value="s12" className="mt-0"><S12Tab selRef={selRef} /></TabsContent>
          <TabsContent value="notes" className="mt-0"><NotesTab selRef={selRef} /></TabsContent>
          <TabsContent value="conclude" className="mt-0"><ConcludeTab selRef={selRef} /></TabsContent>
        </div>
      </Tabs>
    </div>
  );
}