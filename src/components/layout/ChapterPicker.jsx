import React, { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { useStudy } from '@/lib/StudyContext';
import BookChapterGrid from '@/components/layout/BookChapterGrid';

export default function ChapterPicker() {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const { state } = useStudy();
  const trigger = (
    <button className="h-10 px-3 rounded-lg border border-hairline bg-surface hover:bg-surface-hover flex items-center gap-2 text-sm font-semibold text-ink whitespace-nowrap">
      <BookOpen className="w-4 h-4 text-gold" />
      {state.reading.book} {state.reading.chapter}
      <ChevronDown className="w-4 h-4 text-ink-muted" />
    </button>
  );
  const body = <BookChapterGrid key={String(open)} onDone={() => setOpen(false)} />;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="bg-surface border-hairline text-ink max-h-[85vh]">
          <DrawerHeader>
            <DrawerTitle className="font-display text-ink text-xl">Choose a passage</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-8">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-[440px] p-0 bg-surface border-hairline text-ink">
        <div className="max-h-[70vh] overflow-y-auto p-4">{body}</div>
      </PopoverContent>
    </Popover>
  );
}