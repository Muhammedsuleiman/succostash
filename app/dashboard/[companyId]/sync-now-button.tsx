'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function SyncNowButton({ companyId }: { companyId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const handleSync = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sync/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId }),
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  };
  return (
    <Button onClick={handleSync} disabled={loading}>
      {loading ? 'Syncing…' : 'Sync Now'}
    </Button>
  );
}
