import React from 'react';
import { Outlet } from 'react-router-dom';
import IconRail from '@/components/layout/IconRail';
import TopBar from '@/components/layout/TopBar';

export default function AppLayout() {
  return (
    <div className="h-[100dvh] flex bg-canvas text-ink font-ui overflow-hidden">
      <IconRail />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main className="flex-1 min-h-0 relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
}