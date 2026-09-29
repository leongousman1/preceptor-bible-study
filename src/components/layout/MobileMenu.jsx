import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { NAV } from '@/components/layout/nav';
import { useAuth } from '@/lib/AuthContext';

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="md:hidden w-11 h-11 -ml-1 rounded-lg flex items-center justify-center text-ink hover:bg-surface-hover" aria-label="Open menu">
          <Menu className="w-5 h-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="bg-surface border-hairline text-ink w-72">
        <SheetTitle className="font-display text-ink text-xl mb-6">Bible <span className="text-gold">Preceptor</span></SheetTitle>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `h-12 px-3 rounded-lg flex items-center gap-3 text-base ${isActive ? 'bg-gold-muted text-gold' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`
              }
            >
              <Icon className="w-5 h-5" /> {label}
            </NavLink>
          ))}
          {user && (
            <button
              onClick={() => { setOpen(false); logout(); }}
              className="h-12 px-3 mt-2 rounded-lg flex items-center gap-3 text-base text-ink-muted border-t border-hairline pt-3 hover:bg-surface-hover hover:text-ember"
            >
              <LogOut className="w-5 h-5" /> Sign out
            </button>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}