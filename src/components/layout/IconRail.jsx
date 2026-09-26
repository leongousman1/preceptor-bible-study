import React from 'react';
import { NavLink } from 'react-router-dom';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NAV } from '@/components/layout/nav';

export default function IconRail() {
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
                  `w-11 h-11 rounded-lg flex items-center justify-center transition-colors ${label === 'Settings' ? 'mt-auto' : ''} ${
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
      </nav>
    </TooltipProvider>
  );
}