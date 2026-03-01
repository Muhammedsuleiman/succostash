import { getCompanyById } from '@/lib/db/queries';
import { countMembersByCompanyId } from '@/lib/db/queries';
import { PLANS, getNextPlan, type PlanKey } from '@/lib/plans';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SyncMembersButton } from './sync-members-button';
import { NotificationEmailForm } from './notification-email-form';
import { UpgradeButton } from './upgrade-button';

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
  const settings = (company?.settings as Record<string, unknown>) ?? {};
  const notificationEmail = (settings.notificationEmail as string) ?? '';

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
            <UpgradeButton companyId={companyId} nextPlan={nextPlan} />
          )}
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-4">
          <p className="font-medium">Notification Email</p>
        </CardHeader>
        <CardContent className="p-0">
          <NotificationEmailForm
            companyId={companyId}
            initialEmail={notificationEmail}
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
