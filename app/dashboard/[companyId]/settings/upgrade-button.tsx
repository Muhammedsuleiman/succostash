'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
  const planId = PLAN_IDS[planKey];
  if (planId) return `https://whop.com/checkout/${planId}`;
  return null;
}

export function UpgradeButton({
  companyId,
  nextPlan,
}: {
  companyId: string;
  nextPlan: string;
}) {
  const [loading, setLoading] = useState(false);
  const { isInWhopIframe, inAppPurchase, openWhopUrl } = useWhopIframe();

  const handleUpgrade = async () => {
    setLoading(true);

    const planId = PLAN_IDS[nextPlan];
    if (!planId) {
      alert('Plan not configured');
      setLoading(false);
      return;
    }

    try {
      // Try inline purchase only when we're confirmed inside the Whop iframe.
      if (isInWhopIframe) {
        // Create a server-side checkout configuration so the newer @whop/iframe
        // SDK can open the inline payment modal with both planId and id.
        let configId: string | null = null;
        let resolvedPlanId = planId;
        try {
          const configRes = await fetch('/api/checkout/configure', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: nextPlan, companyId }),
          });
          if (configRes.ok) {
            const config = await configRes.json();
            configId = config.id ?? null;
            resolvedPlanId = config.planId ?? planId;
          }
        } catch (e) {
          console.warn('[UpgradeButton] Could not create checkout config:', e);
        }

        const result = await inAppPurchase({
          planId: resolvedPlanId,
          ...(configId ? { id: configId } : {}),
        });

        if (result.success) {
          window.location.reload();
          return;
        }

        // Don't alert on failure — fall through to external checkout.
        console.log("[UpgradeButton] inAppPurchase did not complete:", result.error, "— using external checkout");
      }

      // External checkout — use openWhopUrl so the Whop SDK handles navigation
      // (window.open is blocked by popup blockers inside iframes).
      const checkoutUrl = getCheckoutUrl(nextPlan);
      if (checkoutUrl) {
        await openWhopUrl(checkoutUrl);
      } else {
        alert('Checkout not available');
      }
    } catch {
      alert('Failed to start checkout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleUpgrade} disabled={loading} aria-label="Upgrade plan">
      {loading ? 'Loading...' : `Upgrade to ${nextPlan.charAt(0).toUpperCase() + nextPlan.slice(1)}`}
    </Button>
  );
}
