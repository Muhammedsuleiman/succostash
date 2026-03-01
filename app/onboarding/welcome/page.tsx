'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

function WelcomeContent() {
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
        {/* Center content */}
        <div className="flex-1 flex flex-col items-center justify-center px-8">
          <div className="mb-8">
            <h1 className="text-5xl sm:text-6xl font-bold text-foreground tracking-tight">
              keepr
            </h1>
          </div>

          {/* Tagline */}
          <p className="text-base text-muted-foreground mb-12 tracking-wide">
            Track member health. Reduce churn.
          </p>

          {/* Description */}
          <div
            className="w-full max-w-xs mb-16 opacity-0 animate-fade-in-up"
            style={{ animationDelay: '200ms', animationFillMode: 'forwards' }}
          >
            <p className="text-sm text-foreground/60 leading-relaxed text-center">
              keepr monitors your members&apos; engagement and alerts you before they churn — so you can act early.
            </p>
          </div>
        </div>

        {/* Bottom section */}
        <div className="px-8 pb-12 max-w-sm mx-auto w-full space-y-3">
          <Link href={`/onboarding/features?companyId=${companyId}`}>
            <button className="w-full h-12 bg-primary text-primary-foreground text-sm font-medium rounded-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
              Get started
              <ArrowRight className="h-4 w-4" />
            </button>
          </Link>
          <p className="text-xs text-muted-foreground text-center">
            2 minutes to set up &middot; No credit card required
          </p>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 pb-8">
          <div className="w-2 h-2 rounded-full bg-foreground" />
          <div className="w-2 h-2 rounded-full bg-border" />
          <div className="w-2 h-2 rounded-full bg-border" />
        </div>
      </div>
    </div>
  );
}

export default function WelcomePage() {
  return (
    <Suspense>
      <WelcomeContent />
    </Suspense>
  );
}
