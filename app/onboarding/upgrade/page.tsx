'use client';

import { Suspense } from 'react';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useSearchParams, useRouter } from 'next/navigation';
import { Check, ArrowRight, X } from 'lucide-react';

const PLAN_IDS: Record<string, string> = {
  growth: process.env.NEXT_PUBLIC_GROWTH_PLAN_ID || 'plan_VZbHDS5virwd6',
  pro: process.env.NEXT_PUBLIC_PRO_PLAN_ID || 'plan_DfudiETWVMafV',
  scale: process.env.NEXT_PUBLIC_SCALE_PLAN_ID || 'plan_tcaJXCxwnAjnD',
};

const plans = [
  {
    name: 'Growth',
    key: 'growth',
    price: '$19',
    period: '/mo',
    limit: 'Up to 200 members',
    features: ['Health scores & alerts', 'At-risk member detection', '3 automation rules'],
    cta: 'Get Started',
    hasTrial: false,
    popular: false,
  },
  {
    name: 'Pro',
    key: 'pro',
    price: '$30',
    period: '/mo',
    limit: 'Up to 1,000 members',
    features: ['Everything in Growth', 'Unlimited automations', 'CSV exports + dedicated support'],
    cta: 'Start Free Trial',
    hasTrial: true,
    popular: true,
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
    popular: false,
  },
];

function CheckoutModal({
  planKey,
  companyId,
  onClose,
}: {
  planKey: string;
  companyId: string;
  onClose: () => void;
}) {
  const planId = PLAN_IDS[planKey];
  const checkoutRef = useRef<HTMLDivElement>(null);
  const returnUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/dashboard/${companyId}?upgraded=${planKey}`
      : '';

  useEffect(() => {
    // The Whop checkout loader uses MutationObserver to detect divs with
    // data-whop-checkout-plan-id. If the script loaded before this modal
    // mounted, trigger reinitialisation by dispatching a DOM event that
    // the loader listens for, or simply reload the script module if exposed.
    // Most loader implementations handle late-mounted nodes automatically.
    if (checkoutRef.current) {
      // Fire a custom event in case the loader needs a nudge
      window.dispatchEvent(new Event('whop:checkout:mount'));
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <div className="relative z-10 w-full sm:max-w-md bg-background rounded-t-2xl sm:rounded-2xl overflow-hidden animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div>
            <p className="text-sm font-semibold text-foreground">
              {plans.find((p) => p.key === planKey)?.name} Plan
            </p>
            <p className="text-xs text-muted-foreground">
              {plans.find((p) => p.key === planKey)?.price}
              {plans.find((p) => p.key === planKey)?.period}
              {plans.find((p) => p.key === planKey)?.hasTrial && ' · 2-day free trial'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-accent transition-colors"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        {/* Whop inline checkout — the loader script finds this div and mounts
            an iframe inside it. No redirect to Safari. */}
        <div className="px-5 pb-5 min-h-[420px]">
          <div
            ref={checkoutRef}
            data-whop-checkout-plan-id={planId}
            data-whop-checkout-return-url={returnUrl}
            data-whop-checkout-theme="dark"
            data-whop-checkout-skip-redirect="false"
          />
        </div>
      </div>
    </div>
  );
}

function UpgradeContent() {
  const [mounted, setMounted] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const companyId = searchParams.get('companyId') ?? '';
  const scrollRef = useRef<HTMLDivElement>(null);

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

  const handleSkip = async () => {
    if (!companyId) return;
    setSkipping(true);
    try {
      const response = await fetch(`/api/onboarding/complete?companyId=${companyId}`);
      if (response.redirected) {
        window.location.href = response.url;
      } else {
        router.push(`/dashboard/${companyId}`);
      }
    } catch {
      router.push(`/dashboard/${companyId}`);
    }
  };

  return (
    <>
      {/* Whop checkout embed loader — loads once per page, async */}
      <Script
        src="https://js.whop.com/static/checkout/loader.js"
        strategy="afterInteractive"
      />

      <div className="fixed inset-0 bg-background overflow-y-auto">
        <div
          className={`
            min-h-full flex flex-col items-center justify-center py-8
            transition-all duration-[350ms] ease-out
            ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
          `}
        >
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
            {plans.map((plan) => (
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
                    2-day free trial — no charge today
                  </p>
                )}

                <button
                  onClick={() => setSelectedPlan(plan.key)}
                  disabled={!companyId}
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
                  {plan.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <p
            className="mt-3 text-xs text-muted-foreground md:hidden opacity-0 animate-fade-in-up"
            style={{ animationDelay: '280ms', animationFillMode: 'forwards' }}
          >
            Swipe to see all plans
          </p>

          <div
            className="mt-6 px-8 w-full max-w-md text-center space-y-3 opacity-0 animate-fade-in-up"
            style={{ animationDelay: '320ms', animationFillMode: 'forwards' }}
          >
            <p className="text-xs text-muted-foreground">Cancel anytime. No hidden fees.</p>
            <div className="flex items-center justify-center gap-6">
              <Link
                href={`/onboarding/features?companyId=${companyId}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back
              </Link>
              <button
                onClick={handleSkip}
                disabled={skipping || !companyId}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
              >
                {skipping ? 'Loading…' : 'Skip for now'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Inline checkout modal */}
      {selectedPlan && companyId && (
        <CheckoutModal
          planKey={selectedPlan}
          companyId={companyId}
          onClose={() => setSelectedPlan(null)}
        />
      )}
    </>
  );
}

export default function UpgradePage() {
  return (
    <Suspense>
      <UpgradeContent />
    </Suspense>
  );
}
