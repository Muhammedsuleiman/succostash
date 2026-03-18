'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';

export function NotificationEmailForm({
  companyId,
  initialEmail,
}: {
  companyId: string;
  initialEmail: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/settings/${companyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationEmail: email }),
      });
      if (res.ok) {
        toast({ title: 'Saved', description: 'Alert emails will be sent to this address.' });
      } else {
        toast({ title: 'Failed to save', description: 'Please try again.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Failed to save', description: 'Check your connection and try again.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="email">Creator email for alerts</Label>
      <div className="flex gap-2 items-end">
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="max-w-sm"
        />
        <Button onClick={handleSave} disabled={saving} size="sm">
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
