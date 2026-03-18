'use client';

import { Suspense } from 'react';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useWhopIframe } from '@/hooks/use-whop-iframe';
import { Check, ArrowRight } from 'lucide-react';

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

function getCheckoutUrl(planKey: string): string | null {
  const productId = PRODUCT_IDS[planKey];
  if (productId) return `https://whop.com/checkout/${productId}`;
  const planId = PLAN_IDS[planKey];
  if (planId) return `https://whop.com/checkout/${planId}`;
  return null;
}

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

function UpgradeContent() {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const companyId = searchParams.get('companyId') ?? '';
  const { isInIframe, isInWhopIframe, inAppPurchase, openWhopUrl } = useWhopIframe();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    // Scroll to the popular card on mount
    const timer = setTimeout(() => {
      const popularIndex = plans.findIndex((p) => p.popular);
      if (scrollRef.current && popularIndex > 0) {
        const card = scrollRef.current.children[popularIndex] as HTMLElement;
        card?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleUpgrade = async (planKey: string) => {
    if (!companyId) return;
    setLoading(planKey);

    const planId = PLAN_IDS[planKey];
    if (!planId) {
      alert('Plan not configured');
      setLoading(null);
      return;
    }

    try {
      // Always try inline purchase when inside the Whop iframe.
      // Use isInIframe (set synchronously) rather than isInWhopIframe (requires
      // isReady state update) so we never miss a tap due to timing.
      if (isInIframe) {
        let configId: string | null = null;
        let resolvedPlanId = planId;
        try {
          const configRes = await fetch('/api/checkout/configure', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: planKey, companyId }),
          });
          if (configRes.ok) {
            const config = await configRes.json();
            configId = config.id ?? null;
            resolvedPlanId = config.planId ?? planId;
          }
        } catch (e) {
          console.warn('[Upgrade] Could not create checkout config:', e);
        }

        const result = await inAppPurchase({
          planId: resolvedPlanId,
          ...(configId ? { id: configId } : {}),
        });

        if (result.success) {
          await fetch(`/api/onboarding/complete?companyId=${companyId}&plan=${planKey}`);
          router.push(`/dashboard/${companyId}?upgraded=${planKey}`);
          return;
        }

        // inAppPurchase only works in customer/seller_product_view.
        // Fall through to openWhopUrl which uses sdk.openExternalUrl —
        // this opens the URL inside the Whop app (not Safari).
        console.log('[Upgrade] inAppPurchase did not complete:', result.error, '— using in-app URL');
      }

      // Open checkout inside Whop's own browser rather than Safari.
      // sdk.openExternalUrl keeps the user in-app; window.open is last resort.
      const checkoutUrl = getCheckoutUrl(planKey);
      if (checkoutUrl) {
        await openWhopUrl(checkoutUrl);
      } else {
        alert('Checkout not available');
      }
    } catch (error) {
      console.error('Upgrade error:', error);
      alert('Failed to start checkout');
    } finally {
      setLoading(null);
    }
  };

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
              {/* Plan header */}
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

              {/* Features */}
              <ul className="flex-1 space-y-2">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    <Check className={`h-3.5 w-3.5 mt-0.5 flex-shrink-0 ${plan.popular ? 'text-background' : 'text-primary'}`} />
                    <span className={plan.popular ? 'text-background/80' : 'text-muted-foreground'}>{f}</span>
                  </li>
                ))}
              </ul>

              {/* Trial badge */}
              {plan.hasTrial && (
                <p className={`text-xs font-medium ${plan.popular ? 'text-background/70' : 'text-muted-foreground'}`}>
                  2-day free trial — no charge today
                </p>
              )}

              {/* CTA */}
              <button
                onClick={() => handleUpgrade(plan.key)}
                disabled={loading === plan.key || !companyId}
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
                {loading === plan.key ? (
                  <span className="animate-pulse">Loading…</span>
                ) : (
                  <>
                    {plan.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Scroll hint — mobile only */}
        <p
          className="mt-3 text-xs text-muted-foreground md:hidden opacity-0 animate-fade-in-up"
          style={{ animationDelay: '280ms', animationFillMode: 'forwards' }}
        >
          Swipe to see all plans
        </p>

        {/* Footer */}
        <div
          className="mt-6 px-8 w-full max-w-md text-center space-y-3 opacity-0 animate-fade-in-up"
          style={{ animationDelay: '320ms', animationFillMode: 'forwards' }}
        >
          <p className="text-xs text-muted-foreground">
            Cancel anytime. No hidden fees.
          </p>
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
  );
}

export default function UpgradePage() {
  return (
    <Suspense>
      <UpgradeContent />
    </Suspense>
  );
}
