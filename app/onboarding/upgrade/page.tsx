'use client';

import { Suspense } from 'react';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, ArrowRight } from 'lucide-react';
import { useWhopIframe } from '@/hooks/use-whop-iframe';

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

const PLAN_IDS: Record<string, string> = {
  growth: process.env.NEXT_PUBLIC_GROWTH_PLAN_ID || 'plan_VZbHDS5virwd6',
  pro: process.env.NEXT_PUBLIC_PRO_PLAN_ID || 'plan_DfudiETWVMafV',
  scale: process.env.NEXT_PUBLIC_SCALE_PLAN_ID || 'plan_tcaJXCxwnAjnD',
};

const PRODUCT_IDS: Record<string, string> = {
  growth: process.env.NEXT_PUBLIC_GROWTH_PRODUCT_ID || 'prod_IVh5fH2nfnejc',
  pro: process.env.NEXT_PUBLIC_PRO_PRODUCT_ID || 'prod_q8TmWEcQKdnVP',
  scale: process.env.NEXT_PUBLIC_SCALE_PRODUCT_ID || 'prod_NKzqnJNiibCGE',
};

const plans = [
  {
    name: 'Growth',
    key: 'growth',
    price: '$19',
    period: '/mo',
    limit: 'Up to 200 members',
    features: ['Health scores & alerts', 'Signal breakdown per member', 'Email notifications', '3 automation rules', 'CSV export'],
    cta: 'Start Free Trial',
    hasTrial: true,
    trialDays: 3,
    popular: true,
  },
  {
    name: 'Pro',
    key: 'pro',
    price: '$30',
    period: '/mo',
    limit: 'Up to 1,000 members',
    features: ['Everything in Growth', 'Unlimited automations', '30-day score history', 'Dedicated support'],
    cta: 'Get Started',
    hasTrial: false,
    trialDays: 0,
    popular: false,
  },
  {
    name: 'Scale',
    key: 'scale',
    price: '$99',
    period: '/mo',
    limit: 'Up to 5,000 members',
    features: ['Everything in Pro', 'Priority onboarding', 'Volume retention insights'],
    cta: 'Get Started',
    hasTrial: false,
    trialDays: 0,
    popular: false,
  },
];

function UpgradeContent() {
  const [mounted, setMounted] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const companyId = searchParams.get('companyId') ?? '';
  const scrollRef = useRef<HTMLDivElement>(null);
  const { isWhopApp, inAppPurchase, openWhopUrl } = useWhopIframe();

  useEffect(() => {
    setMounted(true);
    const timer = setTimeout(() => {
      const popularIndex = plans.findIndex((p) => p.popular);
      if (scrollRef.current && popularIndex > 0) {
        const card = scrollRef.current.children[popularIndex] as HTMLElement;
        card?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleSelect = async (planKey: string) => {
    setError(null);
    setLoadingPlan(planKey);

    const planId = PLAN_IDS[planKey];
    if (!planId) {
      setError('Plan not configured.');
      setLoadingPlan(null);
      return;
    }

    try {
      if (isWhopApp) {
        const result = await inAppPurchase({ planId });
        if (result.success) {
          window.location.href = `/dashboard/${companyId}?upgraded=${planKey}`;
          return;
        }
        setError("Payment couldn't be completed. Try refreshing the page.");
        return;
      }

      // Outside Whop — open checkout URL directly
      const productId = PRODUCT_IDS[planKey];
      const checkoutUrl = productId
        ? `https://whop.com/checkout/${productId}`
        : `https://whop.com/checkout/${planId}`;
      await openWhopUrl(checkoutUrl);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-background overflow-y-auto">
      <div
        className={`
          min-h-full flex flex-col items-center justify-center py-8
          transition-all duration-[350ms] ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        {/* Step indicator */}
        <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0ms', animationFillMode: 'forwards' }}>
          <StepDots current={4} />
        </div>

        {/* Value header */}
        <div
          className="px-8 w-full max-w-md text-center space-y-2 mb-6 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '50ms', animationFillMode: 'forwards' }}
        >
          <p className="text-xs font-medium text-primary uppercase tracking-widest">
            Stop the silent churn
          </p>
          <h1 className="text-2xl font-bold text-foreground leading-snug">
            Know who's about to leave — before they do.
          </h1>
          <p className="text-sm text-muted-foreground">
            Retaining 2 extra members a month covers the entire cost of keepr. Everything after that is pure upside.
          </p>
        </div>

        {/* Horizontal scroll plan cards */}
        <div
          ref={scrollRef}
          className="
            flex gap-4 px-8 w-full overflow-x-auto snap-x snap-mandatory
            md:grid md:grid-cols-3 md:overflow-visible md:max-w-4xl md:mx-auto
            pb-2 opacity-0 animate-fade-in-up
          "
          style={{
            animationDelay: '150ms',
            animationFillMode: 'forwards',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
          } as React.CSSProperties}
        >
          {plans.map((plan) => {
            const isLoading = loadingPlan === plan.key;
            return (
              <div
                key={plan.key}
                className={`
                  snap-center flex-shrink-0 w-[80vw] max-w-xs md:w-auto
                  rounded-2xl border p-5 flex flex-col gap-4
                  ${plan.popular
                    ? 'border-foreground bg-foreground'
                    : 'border-border bg-card'
                  }
                `}
              >
                <div>
                  {plan.popular && (
                    <span className="inline-block mb-2 px-2 py-0.5 text-xs font-medium rounded-full bg-background text-foreground border border-border">
                      Most Popular
                    </span>
                  )}
                  <div className="flex items-baseline gap-1">
                    <span className={`text-3xl font-bold ${plan.popular ? 'text-background' : 'text-foreground'}`}>
                      {plan.price}
                    </span>
                    <span className={`text-sm ${plan.popular ? 'text-background/60' : 'text-muted-foreground'}`}>
                      {plan.period}
                    </span>
                  </div>
                  <p className={`text-sm font-semibold mt-0.5 ${plan.popular ? 'text-background' : 'text-foreground'}`}>
                    {plan.name}
                  </p>
                  <p className={`text-xs mt-0.5 ${plan.popular ? 'text-background/60' : 'text-muted-foreground'}`}>
                    {plan.limit}
                  </p>
                </div>

                <ul className="flex-1 space-y-2">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs">
                      <Check className={`h-3.5 w-3.5 mt-0.5 flex-shrink-0 ${plan.popular ? 'text-background' : 'text-primary'}`} />
                      <span className={plan.popular ? 'text-background/80' : 'text-muted-foreground'}>{f}</span>
                    </li>
                  ))}
                </ul>

                {plan.hasTrial && (
                  <p className={`text-xs font-medium ${plan.popular ? 'text-background/70' : 'text-muted-foreground'}`}>
                    {plan.trialDays}-day free trial — no charge today
                  </p>
                )}

                <button
                  onClick={() => handleSelect(plan.key)}
                  disabled={!companyId || loadingPlan !== null}
                  className={`
                    w-full py-3 rounded-full text-sm font-semibold
                    flex items-center justify-center gap-1.5
                    transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed
                    ${plan.popular
                      ? 'bg-background text-foreground hover:opacity-90'
                      : 'bg-foreground text-background hover:opacity-90'
                    }
                  `}
                >
                  {isLoading ? 'Opening...' : plan.cta}
                  {!isLoading && <ArrowRight className="h-3.5 w-3.5" />}
                </button>
              </div>
            );
          })}
        </div>

        <p
          className="mt-3 text-xs text-muted-foreground md:hidden opacity-0 animate-fade-in-up"
          style={{ animationDelay: '280ms', animationFillMode: 'forwards' }}
        >
          Swipe to see all plans
        </p>

        {error && (
          <p className="mt-3 text-xs text-destructive px-8 text-center">{error}</p>
        )}

        <div
          className="mt-6 px-8 w-full max-w-md text-center space-y-3 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '320ms', animationFillMode: 'forwards' }}
        >
          <p className="text-xs text-muted-foreground">Cancel anytime. No hidden fees.</p>
          <Link
            href={`/onboarding/snapshot?companyId=${companyId}`}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            &larr; Back
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function UpgradePage() {
  return (
    <Suspense>
      <UpgradeContent />
    </Suspense>
  );
}
