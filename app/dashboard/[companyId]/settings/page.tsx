import { getCompanyById } from '@/lib/db/queries';
import { countMembersByCompanyId } from '@/lib/db/queries';
import { PLANS, getNextPlan, type PlanKey } from '@/lib/plans';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
  const planConfig = PLANS[plan];
  const limit = planConfig.limit;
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
            Current plan: <strong>{planConfig.name}</strong> — {memberCount} / {limit} members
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
          {planConfig.emailNotifications ? (
            <NotificationEmailForm
              companyId={companyId}
              initialEmail={notificationEmail}
            />
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Get emailed when a member goes at-risk or a payment fails.
              </p>
              <div className="rounded-lg border border-dashed p-4 flex items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  Email notifications are available on the Growth plan and above.
                </p>
                {nextPlan && (
                  <UpgradeButton companyId={companyId} nextPlan={nextPlan} />
                )}
              </div>
            </div>
          )}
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
          {planConfig.csvExport ? (
            <Button variant="outline" asChild>
              <a href={`/api/export/csv?companyId=${companyId}`} download>
                Export CSV
              </a>
            </Button>
          ) : (
            <div className="rounded-lg border border-dashed p-4 flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                CSV export is available on the Growth plan and above.
              </p>
              {nextPlan && (
                <UpgradeButton companyId={companyId} nextPlan={nextPlan} />
              )}
            </div>
          )}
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
