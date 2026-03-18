'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

const scenarios = [
  {
    label: 'The silent cancellation',
    detail:
      "A member hasn\u2019t logged in for 14 days and is about to cancel \u2014 keepr catches this and alerts you before they\u2019re gone.",
  },
  {
    label: 'The failed payment',
    detail:
      'A payment failure silently becomes a lost member — keepr flags it the moment it happens so you can act.',
  },
  {
    label: 'The engagement drop',
    detail:
      'A healthy member suddenly drops in activity — keepr scores every member daily so you see the shift early.',
  },
];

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
          min-h-full flex flex-col items-center justify-center px-8 py-12
          transition-all duration-[350ms] ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        <div className="w-full max-w-md space-y-8">
          {/* Opening hook */}
          <p
            className="text-lg font-semibold text-foreground leading-snug opacity-0 animate-fade-in-up"
            style={{ animationDelay: '50ms', animationFillMode: 'forwards' }}
          >
            Most Whop sellers lose 20\u201330% of their members every month without knowing why \u2014 until it\u2019s too late.
          </p>

          {/* Scenarios */}
          <div className="space-y-4">
            {scenarios.map((scenario, i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-border bg-card opacity-0 animate-fade-in-up"
                style={{
                  animationDelay: `${150 + i * 120}ms`,
                  animationFillMode: 'forwards',
                }}
              >
                <p className="text-sm font-semibold text-foreground mb-1">
                  {scenario.label}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {scenario.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Closing line */}
          <p
            className="text-sm text-muted-foreground leading-relaxed opacity-0 animate-fade-in-up"
            style={{ animationDelay: '530ms', animationFillMode: 'forwards' }}
          >
            keepr gives every member a health score so you always know who needs attention before they leave.
          </p>

          {/* Navigation */}
          <div
            className="flex gap-3 opacity-0 animate-fade-in-up"
            style={{ animationDelay: '620ms', animationFillMode: 'forwards' }}
          >
            <Link href={`/onboarding/welcome?companyId=${companyId}`} className="flex-1">
              <button className="w-full h-12 text-sm font-medium text-muted-foreground rounded-full border border-border hover:bg-accent transition-colors">
                Back
              </button>
            </Link>
            <Link href={`/onboarding/upgrade?companyId=${companyId}`} className="flex-1">
              <button className="w-full h-12 bg-primary text-primary-foreground text-sm font-medium rounded-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
                Continue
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
