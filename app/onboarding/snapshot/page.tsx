'use client';

import { Suspense } from 'react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Users, AlertTriangle, RefreshCw, CalendarClock } from 'lucide-react';

interface SnapshotData {
  totalMembers: number;
  cancellingCount: number;
  upcomingRenewals: number;
  estimatedAtRisk: number;
  synced: boolean;
}

function StepDots({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5 mb-8">
      {[1, 2, 3, 4].map((s) => (
        <span
          key={s}
          className={`rounded-full transition-all ${
            s <= current
              ? 'w-4 h-1.5 bg-foreground'
              : 'w-1.5 h-1.5 bg-foreground/20'
          }`}
        />
      ))}
    </div>
  );
}

function StatCard({
  icon: Icon,
  value,
  label,
  sublabel,
  highlight,
}: {
  icon: React.ElementType;
  value: string | number;
  label: string;
  sublabel?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 ${
        highlight ? 'border-destructive/40 bg-destructive/5' : 'border-border bg-card'
      }`}
    >
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          highlight ? 'bg-destructive/10' : 'bg-muted'
        }`}
      >
        <Icon
          className={`h-4 w-4 ${highlight ? 'text-destructive' : 'text-muted-foreground'}`}
        />
      </div>
      <div className="min-w-0">
        <p className={`text-2xl font-bold leading-none ${highlight ? 'text-destructive' : 'text-foreground'}`}>
          {value}
        </p>
        <p className="mt-1 text-sm font-medium text-foreground">{label}</p>
        {sublabel && (
          <p className="mt-0.5 text-xs text-muted-foreground">{sublabel}</p>
        )}
      </div>
    </div>
  );
}

function SnapshotContent() {
  const searchParams = useSearchParams();
  const companyId = searchParams.get('companyId') ?? '';
  const [data, setData] = useState<SnapshotData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!companyId) return;
    fetch(`/api/onboarding/snapshot?companyId=${companyId}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setError(true));
  }, [companyId]);

  const loading = !data && !error;

  return (
    <div className="fixed inset-0 bg-background overflow-y-auto">
      <div className="min-h-full flex flex-col items-center justify-center px-8 py-8">
        <div className="w-full max-w-md">
          <StepDots current={3} />

          {loading && (
            <div className="space-y-6 animate-pulse">
              <div>
                <div className="h-5 w-40 bg-muted rounded mb-2" />
                <div className="h-8 w-72 bg-muted rounded" />
              </div>
              <div className="space-y-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-muted" />
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground justify-center pt-2">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Scanning your community…
              </div>
            </div>
          )}

          {error && (
            <div className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                Couldn&apos;t load your community data. You can still continue.
              </p>
              <Link href={`/onboarding/upgrade?companyId=${companyId}`}>
                <button className="w-full h-12 bg-primary text-primary-foreground text-sm font-medium rounded-full flex items-center justify-center gap-2">
                  Continue anyway
                  <ArrowRight className="h-4 w-4" />
                </button>
              </Link>
            </div>
          )}

          {data && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium text-primary uppercase tracking-widest mb-2">
                  Your community, right now
                </p>
                <h1 className="text-2xl font-bold text-foreground leading-snug">
                  {data.estimatedAtRisk > 0
                    ? `${data.estimatedAtRisk} members could leave this month.`
                    : 'Here's what's happening with your members.'}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  keepr tracks these in real time so you can act before they churn.
                </p>
              </div>

              <div className="space-y-3">
                <StatCard
                  icon={Users}
                  value={data.totalMembers}
                  label="Active members"
                  sublabel="Currently in your community"
                />
                {data.estimatedAtRisk > 0 && (
                  <StatCard
                    icon={AlertTriangle}
                    value={data.estimatedAtRisk}
                    label="Estimated at risk"
                    sublabel="Based on typical Whop community churn rates"
                    highlight
                  />
                )}
                {data.cancellingCount > 0 && (
                  <StatCard
                    icon={RefreshCw}
                    value={data.cancellingCount}
                    label="Already cancelled auto-renew"
                    sublabel="They'll be gone at their next billing date"
                    highlight
                  />
                )}
                {data.upcomingRenewals > 0 && (
                  <StatCard
                    icon={CalendarClock}
                    value={data.upcomingRenewals}
                    label="Renewals in the next 7 days"
                    sublabel="High-risk window — failed payments spike here"
                  />
                )}
              </div>

              <p className="text-xs text-muted-foreground text-center">
                keepr would alert you the moment any of these become a problem.
              </p>

              <div className="space-y-3 pt-1">
                <Link href={`/onboarding/upgrade?companyId=${companyId}`}>
                  <button className="w-full h-12 bg-primary text-primary-foreground text-sm font-medium rounded-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
                    Protect my community
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </Link>
                <Link
                  href={`/onboarding/features?companyId=${companyId}`}
                  className="block text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Back
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SnapshotPage() {
  return (
    <Suspense>
      <SnapshotContent />
    </Suspense>
  );
}
