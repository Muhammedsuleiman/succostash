import { getMemberById } from '@/lib/db/queries';
import { getHealthScoreByMemberId } from '@/lib/db/queries';
import { getScoreHistoryByMemberId } from '@/lib/db/queries';
import { getActivityEventsByMemberId } from '@/lib/db/queries';
import { getInterventionsByMemberId } from '@/lib/db/queries';
import { getCompanyById } from '@/lib/db/queries';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { MemberTimelineChart } from '@/components/dashboard/member-timeline-chart';
import { MemberActivityLog } from '@/components/dashboard/member-activity-log';
import { MemberProfileHeader } from '@/components/dashboard/member-profile-header';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CreatorNoteEditor } from './creator-note-editor';
import { PLANS, getNextPlan, type PlanKey } from '@/lib/plans';
import { UpgradeButton } from '../../settings/upgrade-button';

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ companyId: string; memberId: string }>;
}) {
  const { companyId, memberId } = await params;
  const [member, health, events, interventions, company] = await Promise.all([
    getMemberById(memberId),
    getHealthScoreByMemberId(memberId),
    getActivityEventsByMemberId(memberId, 20, 0),
    getInterventionsByMemberId(memberId),
    getCompanyById(companyId),
  ]);
  if (!member || member.companyId !== companyId) notFound();

  const plan = (company?.plan ?? 'free') as PlanKey;
  const planConfig = PLANS[plan];
  const nextPlan = getNextPlan(plan);
  const history = await getScoreHistoryByMemberId(memberId, planConfig.scoreHistoryDays);

  const displayName = member.name ?? member.username ?? member.email ?? 'Unknown';

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/${companyId}`}>
          <Button variant="ghost" size="sm">← Back</Button>
        </Link>
      </div>
      <MemberProfileHeader
        member={member}
        health={health}
        displayName={displayName}
      />
      <section className="grid gap-6 md:grid-cols-2">
        {/* Signal breakdown — Growth+ only */}
        <Card className="rounded-lg shadow-sm p-5">
          <CardHeader className="p-0 pb-2">
            <p className="text-sm font-medium">Signal breakdown</p>
          </CardHeader>
          <CardContent className="p-0 space-y-2">
            {planConfig.signalBreakdown && health ? (
              <>
                <SignalBar label="Login (14-day)" value={health.loginSignal ?? 50} />
                <SignalBar label="Payment" value={health.paymentSignal ?? 50} />
                <SignalBar label="Frequency" value={health.frequencySignal ?? 50} />
                <SignalBar label="Sentiment" value={health.sentimentSignal ?? 50} />
              </>
            ) : (
              <LockedFeature
                description="See exactly what's driving this member's score — login activity, payment health, engagement frequency, and sentiment."
                nextPlan={nextPlan}
                companyId={companyId}
              />
            )}
          </CardContent>
        </Card>

        {/* Score trend — depth gated by plan */}
        <Card className="rounded-lg shadow-sm p-5">
          <CardHeader className="p-0 pb-2 flex flex-row items-center justify-between">
            <p className="text-sm font-medium">
              Score trend ({planConfig.scoreHistoryDays} days)
            </p>
            {!planConfig.signalBreakdown && nextPlan && (
              <span className="text-xs text-muted-foreground">
                Upgrade for 14–30 day history
              </span>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <MemberTimelineChart
              data={history.map((h) => ({
                date: h.recordedAt.toISOString().slice(0, 10),
                score: h.score,
                tier: h.tier,
              }))}
            />
          </CardContent>
        </Card>
      </section>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-2">
          <p className="text-sm font-medium">Activity timeline</p>
        </CardHeader>
        <CardContent className="p-0">
          <MemberActivityLog events={events} />
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-2">
          <p className="text-sm font-medium">Creator note</p>
        </CardHeader>
        <CardContent className="p-0">
          <CreatorNoteEditor
            memberId={member.id}
            initialNote={member.creatorNote ?? ''}
          />
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm p-5">
        <CardHeader className="p-0 pb-2">
          <p className="text-sm font-medium">Intervention history</p>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="space-y-2">
            {interventions.length === 0 ? (
              <li className="text-sm text-muted-foreground">None</li>
            ) : (
              interventions.map((i) => (
                <li key={i.id} className="text-sm">
                  <span className="font-medium">{i.type}</span>
                  <span className="text-muted-foreground"> — {i.outcome ?? '—'} at {new Date(i.createdAt).toLocaleString()}</span>
                </li>
              ))
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function SignalBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-0.5">
        <span>{label}</span>
        <span>{value} / 100</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function LockedFeature({
  description,
  nextPlan,
  companyId,
}: {
  description: string;
  nextPlan: PlanKey | null;
  companyId: string;
}) {
  return (
    <div className="rounded-lg border border-dashed p-4 space-y-3">
      <p className="text-sm text-muted-foreground">{description}</p>
      {nextPlan && (
        <UpgradeButton companyId={companyId} nextPlan={nextPlan} />
      )}
    </div>
  );
}
