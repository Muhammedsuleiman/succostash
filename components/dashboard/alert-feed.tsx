'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ALERT_LABELS: Record<string, { label: string; color: string }> = {
  payment_failed:           { label: 'Payment failed',         color: 'text-red-500' },
  payment_past_due:         { label: 'Payment past due',        color: 'text-red-500' },
  cancel_at_period_end:     { label: 'Cancellation scheduled',  color: 'text-amber-500' },
  membership_cancelled:     { label: 'Membership cancelled',    color: 'text-red-500' },
  low_health:               { label: 'Low health score',        color: 'text-amber-500' },
  inactive:                 { label: 'No recent activity',      color: 'text-amber-500' },
  engagement_drop:          { label: 'Engagement dropped',      color: 'text-amber-500' },
  renewal_soon:             { label: 'Renewal coming up',       color: 'text-blue-500' },
};

function formatAlertType(type: string): { label: string; color: string } {
  return ALERT_LABELS[type] ?? {
    label: type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    color: 'text-muted-foreground',
  };
}

export interface AlertItem {
  id: string;
  memberId: string;
  alertType: string;
  message: string;
  createdAt: Date;
  isRead?: boolean;
}

export interface AlertFeedProps {
  alerts: AlertItem[];
  companyId: string;
}

function formatTimeAgo(d: Date): string {
  const sec = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (sec < 60) return 'just now';
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

export function AlertFeed({ alerts, companyId }: AlertFeedProps) {
  const router = useRouter();
  const handleMarkAllRead = async () => {
    await fetch(`/api/alerts/mark-read?companyId=${encodeURIComponent(companyId)}`, { method: 'POST' });
    router.refresh();
  };
  return (
    <Card className="rounded-lg shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <p className="text-sm font-medium">Alerts</p>
        {alerts.length > 0 && (
          <Button variant="ghost" size="sm" onClick={handleMarkAllRead} aria-label="Mark all alerts as read">
            Clear all
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <ul className="space-y-1">
          {alerts.length === 0 ? (
            <li className="text-xs text-muted-foreground py-2">No new alerts — all clear.</li>
          ) : (
            alerts.map((a) => {
              const { label, color } = formatAlertType(a.alertType);
              return (
                <li
                  key={a.id}
                  className="animate-in slide-in-from-right-200 duration-200 rounded-md p-2 -mx-2 hover:bg-muted/50 transition-colors"
                >
                  <Link
                    href={`/dashboard/${companyId}/members/${a.memberId}`}
                    className="block"
                  >
                    <span className={cn('text-xs font-semibold', color)}>{label}</span>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{a.message}</p>
                    <span className="text-[10px] text-muted-foreground/60">{formatTimeAgo(a.createdAt)}</span>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
