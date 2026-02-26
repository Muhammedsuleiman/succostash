'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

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
            Mark all read
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {alerts.length === 0 ? (
            <li className="text-sm text-muted-foreground">No alerts</li>
          ) : (
            alerts.map((a) => (
              <li
                key={a.id}
                className={cn(
                  'animate-in slide-in-from-right-200 duration-200 rounded-md p-2 -mx-2 hover:bg-muted/50 transition-colors'
                )}
              >
                <Link
                  href={`/dashboard/${companyId}/members/${a.memberId}`}
                  className="block text-sm"
                >
                  <span className="font-medium">{a.alertType.replace('_', ' ')}</span>
                  <span className="text-muted-foreground"> — {a.message}</span>
                  <span className="text-muted-foreground text-xs block mt-0.5">
                    {formatTimeAgo(a.createdAt)}
                  </span>
                </Link>
              </li>
            ))
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
