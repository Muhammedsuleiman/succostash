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
          {/* Logo */}
          <div className="mb-8 flex flex-col items-center">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-foreground flex items-center justify-center transition-transform duration-500 hover:scale-105">
              <svg
                className="w-10 h-10 sm:w-12 sm:h-12 text-background"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                />
              </svg>
            </div>
            <h1 className="text-lg font-medium text-foreground tracking-tight mt-4">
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
