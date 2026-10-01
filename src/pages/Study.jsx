import React from 'react';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { useStudy } from '@/lib/StudyContext';
import StudyTrailBar from '@/components/reader/StudyTrailBar';
import PrimaryActions from '@/components/home/PrimaryActions';
import ScriptureCanvas from '@/components/reader/ScriptureCanvas';
import MobileBottomBar from '@/components/reader/MobileBottomBar';
import Inspector from '@/components/inspector/Inspector';

export default function Study() {
  const isMobile = useIsMobile();
  const { insightsOpen, setInsightsOpen } = useStudy();

  return (
    <div className="h-full flex">
      <section data-scroll className="relative w-full md:w-[65%] h-full overflow-y-auto">
        <StudyTrailBar />
        <PrimaryActions />
        <ScriptureCanvas />
      </section>
      {!isMobile && (
        <aside className="w-[35%] h-full border-l border-hairline bg-surface flex">
          <Inspector />
        </aside>
      )}
      {isMobile && (
        <>
          <MobileBottomBar />
          <Drawer open={insightsOpen} onOpenChange={setInsightsOpen}>
            <DrawerContent className="bg-surface border-hairline text-ink h-[85vh]">
              <DrawerTitle className="sr-only">Preceptor Insights</DrawerTitle>
              <div className="flex-1 min-h-0 flex">
                <Inspector />
              </div>
            </DrawerContent>
          </Drawer>
        </>
      )}
    </div>
  );
}