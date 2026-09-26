import React from 'react';
import { NotebookPen } from 'lucide-react';
import EmptyHint from '@/components/inspector/EmptyHint';
import NoteEditor from '@/components/inspector/NoteEditor';

export default function NotesTab({ selRef }) {
  if (!selRef) return <EmptyHint icon={NotebookPen} title="No verse selected">Select a verse to write a private note.</EmptyHint>;
  return <NoteEditor key={selRef} refStr={selRef} />;
}