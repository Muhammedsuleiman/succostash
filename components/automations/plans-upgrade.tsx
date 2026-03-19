'use client';

import { useState } from 'react';
import { Zap, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useWhopIframe } from '@/hooks/use-whop-iframe';
import { PLAN_IDS } from '@/app/dashboard/[companyId]/settings/upgrade-button';

const PLANS = [
  {
    key: 'growth',
    name: 'Growth',
    price: '$19',
    period: '/mo',
    members: '200 members',
    rules: '3 automation rules',
    badge: null,
  },
  {
    key: 'pro',
    name: 'Pro',
    price: '$30',
    period: '/mo',
    members: '1,000 members',
    rules: 'Unlimited rules',
    badge: 'Most popular',
  },
  {
    key: 'scale',
    name: 'Scale',
    price: '$99',
    period: '/mo',
    members: '5,000 members',
    rules: 'Unlimited rules',
    badge: null,
  },
] as const;

export function AutomationsPlansUpgrade({ companyId: _companyId }: { companyId: string }) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { isWhopApp, inAppPurchase, openWhopUrl } = useWhopIframe();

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
        // Inside Whop (iframe or mobile WebView) — trigger inline payment modal.
        const result = await inAppPurchase({ planId });
        if (result.success) {
          window.location.reload();
          return;
        }
        setError("Payment screen couldn't open. Try refreshing the page.");
        return;
      }

      // Outside Whop — open checkout directly.
      await openWhopUrl(`https://whop.com/checkout/${planId}`);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="space-y-5 py-2">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Zap className="h-4 w-4 text-muted-foreground" />
        </div>
        <div>
          <p className="font-semibold text-foreground">Unlock Automations</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            Set rules that run automatically — like alerting you when a payment fails,
            a member goes quiet, or a renewal is coming up.
          </p>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {PLANS.map((plan) => {
          const isLoading = loadingPlan === plan.key;
          return (
            <div
              key={plan.key}
              className={cn(
                'relative flex flex-col rounded-xl border bg-card p-4 gap-3 transition-shadow',
                plan.badge ? 'border-foreground/30 shadow-sm' : 'border-border',
              )}
            >
              {plan.badge && (
                <span className="absolute -top-2.5 left-3 rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background">
                  {plan.badge}
                </span>
              )}
              <div>
                <p className="text-sm font-semibold text-foreground">{plan.name}</p>
                <div className="flex items-baseline gap-0.5 mt-0.5">
                  <span className="text-xl font-bold text-foreground">{plan.price}</span>
                  <span className="text-xs text-muted-foreground">{plan.period}</span>
                </div>
              </div>

              <ul className="space-y-1.5 flex-1">
                {[plan.rules, plan.members].map((feature) => (
                  <li key={feature} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                size="sm"
                variant={plan.badge ? 'default' : 'outline'}
                className="w-full"
                disabled={loadingPlan !== null}
                onClick={() => handleSelect(plan.key)}
                aria-label={`Upgrade to ${plan.name}`}
              >
                {isLoading ? 'Opening...' : `Choose ${plan.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      {error && (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}
