'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function SyncMembersButton({ companyId }: { companyId: string }) {
  const [loading, setLoading] = useState(false);
  const handleSync = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sync/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId }),
      });
      if (res.ok) {
        window.location.reload();
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <Button onClick={handleSync} disabled={loading}>
      {loading ? 'Syncing…' : 'Sync Members Now'}
    </Button>
  );
}
