import { getCompanyById } from '@/lib/db/queries';
import { getAutomationsByCompanyId } from '@/lib/db/queries';
import { PLANS, type PlanKey } from '@/lib/plans';
import { RuleBuilder } from '@/components/automations/rule-builder';
import { AutomationsPlansUpgrade } from '@/components/automations/plans-upgrade';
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
  const subscriptionStatus = company?.subscriptionStatus ?? 'active';
  const hasActiveSub = plan === 'free' || ['active', 'trialing'].includes(subscriptionStatus);
  const needsUpgrade = plan === 'free' || !hasActiveSub;
  const ruleLimit = PLANS[plan].automationRules;
  const rulesUsed = automations.length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold">Automations</h1>
        <p className="text-muted-foreground text-sm">
          Rules that run automatically when something happens in your community.
        </p>
      </div>
      {needsUpgrade ? (
        <Card className="rounded-xl shadow-sm p-5">
          <AutomationsPlansUpgrade companyId={companyId} />
        </Card>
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
                plan={plan}
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
