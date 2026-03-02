'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Activity, Bell, Zap, Shield } from 'lucide-react';

const features = [
  {
    icon: Activity,
    label: 'Health scores',
    detail: 'Every member scored 0–100 based on engagement, payments, and tenure.',
  },
  {
    icon: Bell,
    label: 'Churn alerts',
    detail: 'Get notified the moment a member shows signs of leaving.',
  },
  {
    icon: Zap,
    label: 'Automations',
    detail: 'Trigger actions automatically when members hit risk thresholds.',
  },
  {
    icon: Shield,
    label: 'Revenue protection',
    detail: 'Spot problems early and keep your recurring revenue growing.',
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
    <div className="fixed inset-0 bg-background">
      <div
        className={`
          flex flex-col h-full
          transition-all duration-[350ms] ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        {/* Content */}
        <div className="flex-1 flex flex-col items-center justify-center px-8">
          <p className="text-sm font-medium text-muted-foreground mb-10 tracking-wide uppercase">
            What keepr does for you
          </p>

          <div className="w-full max-w-md space-y-4">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div
                  key={i}
                  className="
                    flex items-start gap-4 p-4 rounded-xl
                    border border-border bg-card
                    opacity-0 animate-fade-in-up
                  "
                  style={{
                    animationDelay: `${100 + i * 100}ms`,
                    animationFillMode: 'forwards',
                  }}
                >
                  <div className="w-10 h-10 rounded-full bg-foreground flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-background" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {feature.label}
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">
                      {feature.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom section */}
        <div className="px-8 pb-12 max-w-sm mx-auto w-full space-y-3">
          <div className="flex gap-3">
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

        {/* Progress dots */}
        <div className="flex justify-center gap-2 pb-8">
          <div className="w-2 h-2 rounded-full bg-border" />
          <div className="w-2 h-2 rounded-full bg-foreground" />
          <div className="w-2 h-2 rounded-full bg-border" />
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
