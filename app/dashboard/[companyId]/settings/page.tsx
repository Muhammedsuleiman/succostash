import { getCompanyById } from '@/lib/db/queries';
import { countMembersByCompanyId } from '@/lib/db/queries';
import { PLANS, getNextPlan, type PlanKey } from '@/lib/plans';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { SyncMembersButton } from './sync-members-button';
// ttt

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const [company, memberCount] = await Promise.all([
    getCompanyById(companyId),
    countMembersByCompanyId(companyId),
  ]);
  const plan = (company?.plan ?? 'free') as PlanKey;
  const limit = PLANS[plan].limit;
  const nextPlan = getNextPlan(plan);

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Plan, notifications, and data.
        </p>
      </div>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-4">
          <p className="font-medium">Plan & Billing</p>
        </CardHeader>
        <CardContent className="p-0 space-y-2">
          <p className="text-sm text-muted-foreground">
            Current plan: <strong>{PLANS[plan].name}</strong> — {memberCount} / {limit} members
          </p>
          {nextPlan && (
            <Button asChild aria-label="Upgrade plan">
              <Link href={`/dashboard/${companyId}`}>Upgrade</Link>
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-4">
          <p className="font-medium">Notification Email</p>
        </CardHeader>
        <CardContent className="p-0">
          <Label htmlFor="email">Creator email for alerts</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            className="mt-2 max-w-sm"
          />
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-4">
          <p className="font-medium">Sync</p>
        </CardHeader>
        <CardContent className="p-0 space-y-2">
          <p className="text-sm text-muted-foreground">
            Manually sync members from Whop.
          </p>
          <SyncMembersButton companyId={companyId} />
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-4">
          <p className="font-medium">Data</p>
        </CardHeader>
        <CardContent className="p-0 space-y-2">
          <p className="text-sm text-muted-foreground">
            Export member scores as CSV.
          </p>
          <Button variant="outline" asChild>
            <a href={`/api/export/csv?companyId=${companyId}`} download>
              Export CSV
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-lg border-destructive/50 p-5">
        <CardHeader className="p-0 pb-4">
          <p className="font-medium text-destructive">Danger Zone</p>
        </CardHeader>
        <CardContent className="p-0">
          <p className="text-sm text-muted-foreground mb-4">
            Uninstall app and clear all company data. This cannot be undone.
          </p>
          <Button variant="destructive" disabled>
            Uninstall app
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
