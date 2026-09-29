import React from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NAV } from '@/components/layout/nav';
import { useAuth } from '@/lib/AuthContext';

export default function IconRail() {
  const { user, logout } = useAuth();
  return (
    <TooltipProvider delayDuration={150}>
      <nav className="hidden md:flex w-16 shrink-0 flex-col items-center border-r border-hairline bg-surface py-3 gap-2" aria-label="Main">
        <div className="font-display text-gold text-lg h-10 flex items-center mb-3 tracking-wider">BP</div>
        {NAV.map(({ to, label, icon: Icon }) => (
          <Tooltip key={to}>
            <TooltipTrigger asChild>
              <NavLink
                to={to}
                end={to === '/'}
                aria-label={label}
                className={({ isActive }) =>
                  `w-11 h-11 rounded-lg flex items-center justify-center transition-colors ${
                    isActive ? 'bg-gold-muted text-gold shadow-[0_0_24px_-8px_rgba(212,163,89,0.6)]' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
              </NavLink>
            </TooltipTrigger>
            <TooltipContent side="right" className="bg-surface-hover text-ink border-hairline">{label}</TooltipContent>
          </Tooltip>
        ))}
        {user && (
          <div className="mt-auto pt-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => logout()}
                  aria-label="Sign out"
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-ink-muted hover:text-ember hover:bg-surface-hover transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="bg-surface-hover text-ink border-hairline">Sign out</TooltipContent>
            </Tooltip>
          </div>
        )}
      </nav>
    </TooltipProvider>
  );
}