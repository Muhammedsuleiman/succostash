'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { LayoutDashboard, Zap, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, href: (id: string) => `/dashboard/${id}` },
  { label: 'Automations', icon: Zap, href: (id: string) => `/dashboard/${id}/automations` },
  { label: 'Settings', icon: Settings, href: (id: string) => `/dashboard/${id}/settings` },
];

export function DashboardNav() {
  const { companyId } = useParams<{ companyId: string }>();
  const pathname = usePathname();

  return (
    <>
      {/* ── Top header (all screens) ── */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-12 flex items-center justify-between">
          <span className="text-sm font-bold tracking-tight text-foreground">keepr</span>
          {/* Desktop inline tabs */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map(({ label, icon: Icon, href }) => {
              const path = href(companyId);
              const active = pathname === path;
              return (
                <Link
                  key={label}
                  href={path}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                    active
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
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

      {/* ── Bottom nav (mobile only) ── */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-sm border-t border-border">
        <div className="flex items-stretch">
          {navItems.map(({ label, icon: Icon, href }) => {
            const path = href(companyId);
            const active = pathname === path;
            return (
              <Link
                key={label}
                href={path}
                className={cn(
                  'flex-1 flex flex-col items-center justify-center gap-1 py-3 text-[10px] font-medium transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'stroke-[2.5px]')} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
