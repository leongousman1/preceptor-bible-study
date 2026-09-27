import React from 'react';
import { Outlet } from 'react-router-dom';
import IconRail from '@/components/layout/IconRail';
import TopBar from '@/components/layout/TopBar';
import { useStudy } from '@/lib/StudyContext';

export default function AppLayout() {
  const { hydrating } = useStudy();
  return (
    <div className="h-[100dvh] flex bg-canvas text-ink font-ui overflow-hidden">
      <IconRail />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main className="flex-1 min-h-0 relative">
          {hydrating ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-hairline border-t-gold rounded-full animate-spin" />
            </div>
          ) : <Outlet />}
        </main>
      </div>
    </div>
  );
}