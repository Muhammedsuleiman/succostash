'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function UpgradeButton({
  companyId,
  nextPlan,
}: {
  companyId: string;
  nextPlan: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: nextPlan, companyId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else if (data.error) {
        alert(data.error);
      }
    } catch {
      alert('Failed to create checkout session');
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
