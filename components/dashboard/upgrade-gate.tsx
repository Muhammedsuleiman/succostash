'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export interface UpgradeGateProps {
  message?: string;
  onUpgrade?: () => void;
  children?: React.ReactNode;
}

export function UpgradeGate({
  message = "You've reached your plan limit. Upgrade to track more members.",
  onUpgrade,
  children,
}: UpgradeGateProps) {
  return (
    <Card className="rounded-lg border-amber-500/50 bg-amber-500/5">
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground mb-4">{message}</p>
        {onUpgrade && (
          <Button onClick={onUpgrade} aria-label="Upgrade plan">
            Upgrade
          </Button>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
