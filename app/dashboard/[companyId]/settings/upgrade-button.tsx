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
  const { isInWhopIframe, inAppPurchase, openExternalUrl } = useWhopIframe();

  const handleUpgrade = async () => {
    setLoading(true);

    const planId = PLAN_IDS[nextPlan];
    if (!planId) {
      alert('Plan not configured');
      setLoading(false);
      return;
    }

    try {
      console.log("[UpgradeButton] Starting purchase flow", { isInWhopIframe, planId });

      if (inAppPurchase) {
        const result = await inAppPurchase({ planId });
        console.log("[UpgradeButton] inAppPurchase result:", result);

        if (result.success) {
          window.location.reload();
          return;
        }

        if (result.error && result.error !== 'Whop iframe SDK not available') {
          alert(result.error || 'Purchase failed');
          setLoading(false);
          return;
        }
      }

      console.log("[UpgradeButton] Falling back to external URL");
      const checkoutUrl = getCheckoutUrl(nextPlan);
      if (checkoutUrl) {
        if (openExternalUrl) {
          await openExternalUrl(checkoutUrl, true);
        } else {
          window.open(checkoutUrl, '_blank');
        }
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
