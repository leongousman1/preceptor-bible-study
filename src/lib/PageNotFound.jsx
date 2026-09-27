import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Eyebrow, PageHeading, Card, btnGold } from '@/components/ui/study';

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.substring(1);

  const { data: authData, isFetched } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      try {
        const user = await base44.auth.me();
        return { user, isAuthenticated: true };
      } catch {
        return { user: null, isAuthenticated: false };
      }
    }
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-6 py-10">
      <div className="w-full max-w-md text-center">
        <Link to="/" className="font-display text-ink text-lg tracking-wide">Bible <span className="text-gold">Preceptor</span></Link>
        <Card className="mt-8 p-8">
          <Eyebrow>Error</Eyebrow>
          <div className="font-display text-[80px] leading-none text-gold mt-2">404</div>
          <PageHeading className="mt-4">Page Not Found</PageHeading>
          <p className="text-ink-muted mt-3 leading-relaxed">
            The page <span className="text-ink">&ldquo;{pageName}&rdquo;</span> could not be found in this application.
          </p>
          {isFetched && authData.isAuthenticated && authData.user?.role === 'admin' && (
            <div className="mt-6 p-4 rounded-lg border border-hairline bg-canvas text-left">
              <div className="text-[12px] uppercase tracking-[0.16em] text-gold">Admin Note</div>
              <p className="text-sm text-ink-muted mt-1 leading-relaxed">This page may not be implemented yet. Ask the builder to add it.</p>
            </div>
          )}
          <Link to="/" className={`${btnGold} mt-6`}>Return to Reader</Link>
        </Card>
      </div>
    </div>
  );
}