import { getCompanyById } from '@/lib/db/queries';
import { getAutomationsByCompanyId } from '@/lib/db/queries';
import { PLANS, type PlanKey } from '@/lib/plans';
import { RuleBuilder } from '@/components/automations/rule-builder';
import { UpgradeGate } from '@/components/dashboard/upgrade-gate';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export default async function AutomationsPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const [company, automations] = await Promise.all([
    getCompanyById(companyId),
    getAutomationsByCompanyId(companyId),
  ]);
  const plan = (company?.plan ?? 'free') as PlanKey;
  const needsUpgrade = plan === 'free';
  const ruleLimit = plan === 'growth' ? 3 : 999;
  const rulesUsed = automations.length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Automations</h1>
        <p className="text-muted-foreground text-sm">
          Trigger actions when member health or events match rules.
        </p>
      </div>
      {needsUpgrade ? (
        <UpgradeGate message="Start your free trial to unlock automations." />
      ) : (
        <>
          <Card className="rounded-lg shadow-sm p-5">
            <CardHeader className="p-0 pb-2">
              <p className="text-sm font-medium">
                {rulesUsed} of {ruleLimit} rules used
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <RuleBuilder
                companyId={companyId}
                automations={automations}
                ruleLimit={ruleLimit}
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
