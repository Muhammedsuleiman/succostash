'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, LogOut, CreditCard, Activity } from 'lucide-react';

const scenarios = [
  {
    icon: LogOut,
    label: 'Silent cancellation',
    detail: 'No login in 14 days — keepr alerts you before they leave.',
  },
  {
    icon: CreditCard,
    label: 'Failed payment',
    detail: 'A charge fails quietly — keepr flags it the moment it happens.',
  },
  {
    icon: Activity,
    label: 'Engagement drop',
    detail: 'Activity falls off — keepr scores every member daily so you catch it early.',
  },
];

function StepDots({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5 mb-8">
      {[1, 2, 3, 4].map((s) => (
        <span
          key={s}
          className={`rounded-full transition-all ${
            s <= current
              ? 'w-4 h-1.5 bg-foreground'
              : 'w-1.5 h-1.5 bg-foreground/20'
          }`}
        />
      ))}
    </div>
  );
}

function FeaturesContent() {
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();
  const companyId = searchParams.get('companyId') ?? '';

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="fixed inset-0 bg-background overflow-y-auto">
      <div
        className={`
          min-h-full flex flex-col items-center justify-center px-8 py-8
          transition-all duration-[350ms] ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        <div className="w-full max-w-md space-y-5">
          <StepDots current={2} />
          {/* Hero stat */}
          <div
            className="opacity-0 animate-fade-in-up"
            style={{ animationDelay: '50ms', animationFillMode: 'forwards' }}
          >
            <p className="text-5xl font-bold text-foreground leading-none">20–30%</p>
            <p className="mt-2 text-base font-semibold text-foreground leading-snug">
              of your members churn every month — silently, for reasons you never see.
            </p>
          </div>

          {/* Scenarios */}
          <div className="space-y-3">
            {scenarios.map((scenario, i) => {
              const Icon = scenario.icon;
              return (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card opacity-0 animate-fade-in-up"
                  style={{
                    animationDelay: `${150 + i * 100}ms`,
                    animationFillMode: 'forwards',
                  }}
                >
                  <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{scenario.label}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                      {scenario.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Closing line */}
          <p
            className="text-xs text-muted-foreground leading-relaxed opacity-0 animate-fade-in-up"
            style={{ animationDelay: '480ms', animationFillMode: 'forwards' }}
          >
            keepr gives every member a health score so you always know who needs attention before they leave.
          </p>

          {/* Navigation */}
          <div
            className="flex gap-3 opacity-0 animate-fade-in-up"
            style={{ animationDelay: '560ms', animationFillMode: 'forwards' }}
          >
            <Link href={`/onboarding/welcome?companyId=${companyId}`} className="flex-1">
              <button className="w-full h-12 text-sm font-medium text-muted-foreground rounded-full border border-border hover:bg-accent transition-colors">
                Back
              </button>
            </Link>
            <Link href={`/onboarding/snapshot?companyId=${companyId}`} className="flex-1">
              <button className="w-full h-12 bg-primary text-primary-foreground text-sm font-medium rounded-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
                See my community
                <ArrowRight className="h-4 w-4" />
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FeaturesPage() {
  return (
    <Suspense>
      <FeaturesContent />
    </Suspense>
  );
}
