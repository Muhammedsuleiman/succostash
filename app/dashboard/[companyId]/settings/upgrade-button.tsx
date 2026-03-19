'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useWhopIframe } from '@/hooks/use-whop-iframe';

export const PLAN_IDS: Record<string, string> = {
  growth: process.env.NEXT_PUBLIC_GROWTH_PLAN_ID || 'plan_VZbHDS5virwd6',
  pro:    process.env.NEXT_PUBLIC_PRO_PLAN_ID    || 'plan_DfudiETWVMafV',
  scale:  process.env.NEXT_PUBLIC_SCALE_PLAN_ID  || 'plan_tcaJXCxwnAjnD',
};

const PRODUCT_IDS: Record<string, string> = {
  growth: process.env.NEXT_PUBLIC_GROWTH_PRODUCT_ID || 'prod_IVh5fH2nfnejc',
  pro:    process.env.NEXT_PUBLIC_PRO_PRODUCT_ID    || 'prod_q8TmWEcQKdnVP',
  scale:  process.env.NEXT_PUBLIC_SCALE_PRODUCT_ID  || 'prod_NKzqnJNiibCGE',
};

function getCheckoutUrl(planKey: string): string | null {
  const productId = PRODUCT_IDS[planKey];
  if (productId) return `https://whop.com/checkout/${productId}`;
  const planId = PLAN_IDS[planKey];
  if (planId) return `https://whop.com/checkout/${planId}`;
  return null;
}

export function UpgradeButton({
  companyId: _companyId,
  nextPlan,
  label,
  className,
}: {
  companyId: string;
  nextPlan: string;
  label?: string;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isWhopApp, inAppPurchase, openWhopUrl } = useWhopIframe();

  const handleUpgrade = async () => {
    setLoading(true);
    setError(null);

    const planId = PLAN_IDS[nextPlan];
    if (!planId) {
      setError('Plan not configured.');
      setLoading(false);
      return;
    }

    try {
      if (isWhopApp) {
        // Inside Whop (iframe or mobile WebView) — trigger inline payment modal.
        // Never fall back to Safari; show an error if the SDK call fails.
        const result = await inAppPurchase({ planId });
        if (result.success) {
          window.location.reload();
          return;
        }
        setError('Payment screen couldn\'t open. Try refreshing the page.');
        return;
      }

      // Outside Whop app (e.g. direct browser) — open checkout URL.
      const checkoutUrl = getCheckoutUrl(nextPlan);
      if (checkoutUrl) {
        await openWhopUrl(checkoutUrl);
      } else {
        setError('Checkout not available for this plan.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const buttonLabel = label ?? `Upgrade to ${nextPlan.charAt(0).toUpperCase() + nextPlan.slice(1)}`;

  return (
    <div className="space-y-1.5">
      <Button onClick={handleUpgrade} disabled={loading} className={className} aria-label={buttonLabel}>
        {loading ? 'Opening...' : buttonLabel}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
