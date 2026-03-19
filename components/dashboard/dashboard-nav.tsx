'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { LayoutDashboard, Zap, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Overview',     icon: LayoutDashboard, href: (id: string) => `/dashboard/${id}` },
  { label: 'Automations',  icon: Zap,             href: (id: string) => `/dashboard/${id}/automations` },
  { label: 'Settings',     icon: Settings,        href: (id: string) => `/dashboard/${id}/settings` },
];

export function DashboardNav() {
  const { companyId } = useParams<{ companyId: string }>();
  const pathname = usePathname();

  return (
    <>
      {/* ── Top header (all screens) ── */}
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-12 flex items-center justify-between">
          <span className="text-sm font-bold tracking-tight text-foreground">keepr</span>
          {/* Desktop inline tabs */}
          <nav className="hidden sm:flex items-center gap-1 p-1 rounded-full bg-muted/60 backdrop-blur-sm border border-border/40">
            {navItems.map(({ label, icon: Icon, href }) => {
              const path = href(companyId);
              const active = pathname === path;
              return (
                <Link
                  key={label}
                  href={path}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
                    active
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ── Floating glass tab bar (mobile only) ── */}
      <div className="sm:hidden fixed bottom-5 inset-x-0 z-30 flex justify-center pointer-events-none px-6">
        <nav
          className={cn(
            'pointer-events-auto flex items-center gap-1 p-1.5 rounded-2xl',
            // Glass material
            'bg-background/60 backdrop-blur-2xl',
            // Subtle ring — mimics liquid glass edge
            'ring-1 ring-inset ring-white/20 dark:ring-white/10',
            'border border-border/30',
            // Depth
            'shadow-[0_8px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.10)]',
          )}
        >
          {navItems.map(({ label, icon: Icon, href }) => {
            const path = href(companyId);
            const active = pathname === path;
            return (
              <Link
                key={label}
                href={path}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 px-5 py-2 rounded-xl transition-all duration-200 select-none',
                  active
                    ? 'text-foreground'
                    : 'text-muted-foreground active:scale-95'
                )}
              >
                {/* Active background capsule */}
                {active && (
                  <span
                    className={cn(
                      'absolute inset-0 rounded-xl',
                      'bg-foreground/10 dark:bg-white/15',
                      'ring-1 ring-inset ring-white/25 dark:ring-white/10',
                      'shadow-inner',
                    )}
                  />
                )}
                <Icon
                  className={cn(
                    'relative z-10 transition-all duration-200',
                    active ? 'h-[22px] w-[22px] stroke-[2px]' : 'h-5 w-5 stroke-[1.5px]'
                  )}
                />
                <span className="relative z-10 text-[10px] font-medium leading-none">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
