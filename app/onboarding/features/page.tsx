'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

const features = [
  'Every member gets a health score (0-100) based on engagement, payments, and tenure',
  'Get notified when members show signs of churning — failed payments, cancellations, low activity',
  'Set up automatic actions when members hit risk thresholds',
  'Spot problems early and protect your recurring revenue',
];

function FeaturesContent() {
  const [mounted, setMounted] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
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
          ${isExiting ? 'opacity-0 -translate-y-6' : mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        {/* Content */}
        <div className="flex-1 flex flex-col items-center px-8 pt-14">
          <p className="text-sm font-medium text-foreground mb-12">
            Here&apos;s what you get
          </p>

          <div className="w-full max-w-sm space-y-8">
            {features.map((feature, i) => (
              <p
                key={i}
                className="text-xl font-semibold text-foreground/40 leading-relaxed text-center opacity-0 animate-fade-in-up"
                style={{
                  animationDelay: `${150 + i * 120}ms`,
                  animationFillMode: 'forwards',
                }}
              >
                {feature}
              </p>
            ))}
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
