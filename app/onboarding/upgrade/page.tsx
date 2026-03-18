'use client';

import { Suspense } from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useWhopIframe } from '@/hooks/use-whop-iframe';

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
  // Fallback: use plan ID in checkout URL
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
    description: 'Just getting started — up to 200 members',
    features: ['Up to 200 members', 'Health scores & analytics', 'At-risk member alerts', '3 automation rules', 'Priority support'],
    popular: false,
    cta: 'Get Started',
    hasTrial: false,
  },
  {
    name: 'Pro',
    key: 'pro',
    price: '$30',
    period: '/mo',
    description: 'Growing community — up to 1,000 members',
    features: ['Up to 1,000 members', 'Everything in Growth', 'Unlimited automations', 'CSV exports', 'Dedicated support'],
    popular: true,
    cta: 'Start Free Trial',
    hasTrial: true,
  },
  {
    name: 'Scale',
    key: 'scale',
    price: '$99',
    period: '/mo',
    description: 'Serious operation — up to 5,000 members',
    features: ['Up to 5,000 members', 'Everything in Pro', 'Unlimited automations', 'CSV exports', 'Dedicated support'],
    popular: false,
    cta: 'Get Started',
    hasTrial: false,
  },
];

function UpgradeContent() {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const companyId = searchParams.get('companyId') ?? '';
  const { isInWhopIframe, inAppPurchase, openWhopUrl } = useWhopIframe();

  useEffect(() => {
    setMounted(true);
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
      // Try inline purchase first — only works in seller_product_view /
      // customer_product_view contexts. If the view is wrong, inAppPurchase
      // returns an error and we fall through silently to external checkout.
      if (isInWhopIframe) {
        // Step 1: create a server-side checkout configuration.
        // The newer @whop/iframe SDK requires both planId AND id (the config id)
        // to open the inline payment modal. We fall back to planId-only if the
        // config endpoint is unavailable (older SDK behaviour still works).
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

        // Step 2: attempt inline purchase
        const result = await inAppPurchase({
          planId: resolvedPlanId,
          ...(configId ? { id: configId } : {}),
        });

        if (result.success) {
          await fetch(`/api/onboarding/complete?companyId=${companyId}&plan=${planKey}`);
          router.push(`/dashboard/${companyId}?upgraded=${planKey}`);
          return;
        }

        // Log but do NOT alert — fall through to external checkout below.
        // inAppPurchase fails silently when called outside a supported view.
        console.log("[Upgrade] inAppPurchase did not complete:", result.error, "— using external checkout");
      }

      // External checkout fallback.
      // Must use openWhopUrl (not window.open) — popup blockers prevent
      // window.open from working inside an iframe.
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
          min-h-full flex flex-col items-center justify-center p-6 sm:p-8
          transition-all duration-[350ms] ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        <div className="max-w-5xl w-full space-y-10">
          <div className="text-center space-y-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Pick a plan, pay nothing today
            </h1>
            <p className="text-muted-foreground">
              Try Pro free for 2 days. No charge until your trial ends.
            </p>
          </div>

          {/* ROI callout */}
          <div className="mx-auto max-w-lg rounded-xl border border-border bg-card px-6 py-4 text-center">
            <p className="text-sm text-foreground font-medium">
              If keepr helps you retain just 2 members a month, it pays for itself.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              At $30/mo, that's one retained member covering the cost — the rest is pure upside.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`
                  relative p-6 sm:p-8 rounded-2xl
                  border transition-all duration-300
                  ${plan.popular
                    ? 'border-foreground bg-foreground'
                    : 'border-border bg-card'
                  }
                  hover:scale-[1.02]
                `}
              >
                {plan.popular && (
                  <div
                    className="
                      absolute -top-3 left-1/2 -translate-x-1/2
                      px-3 py-1 text-xs font-medium
                      bg-background text-foreground
                      rounded-full border border-border
                    "
                  >
                    Most Popular
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className={`
                      text-lg font-semibold
                      ${plan.popular ? 'text-background' : 'text-foreground'}
                    `}>
                      {plan.name}
                    </h3>
                    <p className={`
                      text-sm
                      ${plan.popular ? 'text-background/60' : 'text-muted-foreground'}
                    `}>
                      {plan.description}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className={`
                        text-4xl font-bold
                        ${plan.popular ? 'text-background' : 'text-foreground'}
                      `}>
                        {plan.price}
                      </span>
                      <span className={`
                        text-sm
                        ${plan.popular ? 'text-background/60' : 'text-muted-foreground'}
                      `}>
                        {plan.period}
                      </span>
                    </div>
                    {plan.hasTrial && (
                      <p className={`
                        text-xs mt-1
                        ${plan.popular ? 'text-background/50' : 'text-muted-foreground'}
                      `}>
                        2-day free trial included
                      </p>
                    )}
                  </div>

                  <ul className="space-y-2">
                    {plan.features.map((feature, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 text-sm"
                      >
                        <svg
                          className={`
                            w-4 h-4 flex-shrink-0
                            ${plan.popular ? 'text-background' : 'text-foreground'}
                          `}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        <span className={plan.popular ? 'text-background/70' : 'text-muted-foreground'}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleUpgrade(plan.key)}
                    disabled={loading === plan.key || !companyId}
                    className={`
                      w-full py-3.5 mt-2
                      font-medium rounded-full
                      transition-all duration-300
                      active:scale-[0.98]
                      ${plan.popular
                        ? 'bg-background text-foreground hover:scale-[1.02]'
                        : 'bg-foreground text-background hover:scale-[1.02]'
                      }
                      disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                  >
                    {loading === plan.key ? 'Loading...' : plan.cta}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center space-y-4">
            <p className="text-xs text-muted-foreground">
              Pro includes a 2-day free trial. Cancel anytime — no hidden fees.
            </p>

            <div>
              <Link
                href={`/onboarding/features?companyId=${companyId}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                &larr; Back
              </Link>
            </div>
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
