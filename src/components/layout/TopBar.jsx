import React from 'react';
import { Link } from 'react-router-dom';
import MobileMenu from '@/components/layout/MobileMenu';
import ChapterPicker from '@/components/layout/ChapterPicker';
import TranslationSelect from '@/components/layout/TranslationSelect';
import SearchBox from '@/components/search/SearchBox';
import FeedbackDialog from '@/components/feedback/FeedbackDialog';

export default function TopBar() {
  return (
    <header className="h-14 shrink-0 border-b border-hairline bg-canvas flex items-center gap-3 px-3 md:px-5">
      <MobileMenu />
      <Link to="/" className="font-display text-ink tracking-wide text-base md:text-lg whitespace-nowrap">
        Bible <span className="text-gold">Preceptor</span>
      </Link>
      <div className="hidden md:block h-6 w-px bg-hairline" />
      <div className="ml-auto md:ml-0">
        <ChapterPicker />
      </div>
      <div className="hidden md:block">
        <TranslationSelect />
      </div>
      <div className="hidden md:block flex-1 max-w-md ml-auto">
        <SearchBox />
      </div>
      <FeedbackDialog />
    </header>
  );
}