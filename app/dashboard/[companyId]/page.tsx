import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { getCompanyById } from '@/lib/db/queries';
import { countMembersByCompanyId } from '@/lib/db/queries';
import { getMembersByCompanyIdPaginated } from '@/lib/db/queries';
import { getUnreadAlertsByCompanyId } from '@/lib/db/queries';
import { db } from '@/lib/db/index';
import { healthScores } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { HealthOverviewCard } from '@/components/dashboard/health-overview-card';
import { AtRiskMRRCard } from '@/components/dashboard/at-risk-mrr-card';
import { MemberHealthTable } from '@/components/dashboard/member-health-table';
import { HealthDonutChart } from '@/components/dashboard/health-donut-chart';
import { AlertFeed } from '@/components/dashboard/alert-feed';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { isOverLimit, isApproachingLimit, PLANS, getNextPlan } from '@/lib/plans';
import type { PlanKey } from '@/lib/plans';
import { SyncInfoDialog } from '@/components/dashboard/sync-info-dialog';
import { UpgradeButton } from './settings/upgrade-button';

const PAGE_SIZE = 50;

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { companyId } = await params;
  const { page: pageParam } = await searchParams;
  const currentPage = Math.max(1, parseInt(pageParam ?? '1', 10) || 1);
  const offset = (currentPage - 1) * PAGE_SIZE;

  const headersList = await headers();
  const token = headersList.get('x-whop-user-token');
  if (!token) {
    const allHeaders: Record<string, string> = {};
    headersList.forEach((v, k) => { allHeaders[k] = v; });
    console.log('No x-whop-user-token. Headers:', JSON.stringify(allHeaders));
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 p-8">
        <p className="text-muted-foreground">No token found.</p>
      </div>
    );
  }
  let userId: string;
  try {
    const sanitizedToken = token.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    const result = await whopSdk.verifyUserToken(headersWithToken);
    userId = result.userId;
    console.log('Token verified, userId:', userId);
  } catch (err) {
    console.error('verifyUserToken failed:', err);
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 p-8">
        <p className="text-muted-foreground">Unable to verify your identity.</p>
        <p className="text-xs text-muted-foreground/60">
          {err instanceof Error ? err.message : String(err)}
        </p>
      </div>
    );
  }

  const access = await checkUserAccess(userId, companyId);
  console.log('Access check result:', access);
  if (!access.has_access || access.access_level !== 'admin') {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-8">
        <p className="text-muted-foreground">Admin access required.</p>
      </div>
    );
  }

  const company = await getCompanyById(companyId);
  if (!company || !company.onboardingCompleted) {
    redirect(`/onboarding/welcome?companyId=${companyId}`);
  }

  // If members haven't been synced yet, trigger a sync from Whop so the
  // dashboard shows real data instead of 0. Cap at 8 s to avoid timeouts.
  if (!company.lastSyncAt) {
    try {
      const { syncCompanyMembers } = await import('@/lib/whop/sync');
      await Promise.race([
        syncCompanyMembers(companyId),
        new Promise<void>((resolve) => setTimeout(resolve, 8_000)),
      ]);
    } catch {
      // Non-fatal — show whatever is in the DB
    }
  }

  const [memberCount, memberList, alerts] = await Promise.all([
    countMembersByCompanyId(companyId),
    getMembersByCompanyIdPaginated(companyId, { limit: PAGE_SIZE, offset }),
    getUnreadAlertsByCompanyId(companyId, 10),
  ]);
  const totalPages = Math.ceil(memberCount / PAGE_SIZE);

  const plan = (company.plan ?? 'free') as PlanKey;
  const overLimit = isOverLimit(plan, memberCount);
  const approachingLimit = !overLimit && isApproachingLimit(plan, memberCount);
  const nextPlan = getNextPlan(plan);

  const memberIds = memberList.map((m) => m.id);
  const scoresRows =
    memberIds.length > 0
      ? await db
          .select()
          .from(healthScores)
          .where(inArray(healthScores.memberId, memberIds))
      : [];

  const scoreByMember = Object.fromEntries(scoresRows.map((s) => [s.memberId, s]));
  const atRiskTiers = ['at_risk', 'high_risk', 'critical'];
  const atRiskCount = scoresRows.filter((s) => atRiskTiers.includes(s.tier)).length;
  const planPrice = PLANS[plan].price || 19;
  const atRiskMRR = atRiskCount > 0 ? `$${atRiskCount * planPrice}` : '$0';
  const avgScore =
    scoresRows.length > 0
      ? scoresRows.reduce((a, s) => a + s.score, 0) / scoresRows.length
      : 0;

  const tierCounts: Record<string, number> = {
    healthy: 0,
    stable: 0,
    at_risk: 0,
    high_risk: 0,
    critical: 0,
  };
  scoresRows.forEach((s) => {
    tierCounts[s.tier] = (tierCounts[s.tier] ?? 0) + 1;
  });
  const donutData = Object.entries(tierCounts).map(([tier, count]) => ({ tier, count }));

  const tableMembers = memberList
    .map((m) => {
      const hs = scoreByMember[m.id];
      return {
        id: m.id,
        name: m.name,
        username: m.username,
        email: m.email,
        score: hs?.score ?? 50,
        tier: hs?.tier ?? 'stable',
        lastSeenAt: m.lastSeenAt,
        renewalDate: m.renewalDate,
        tenureDays: m.tenureDays,
      };
    })
    .sort((a, b) => a.score - b.score);

  const atRiskLabel = atRiskCount === 0
    ? 'All members looking good'
    : `${atRiskCount} member${atRiskCount !== 1 ? 's' : ''} need${atRiskCount === 1 ? 's' : ''} attention`;

  const subStatus = company.subscriptionStatus ?? 'active';
  const billingBanner =
    subStatus === 'past_due'
      ? { emoji: '⚠️', title: 'Your payment is past due', body: 'Keepr is still running but your subscription payment failed. Update your billing on Whop to keep full access.', red: false }
      : subStatus === 'expired' || subStatus === 'canceled'
      ? { emoji: '🔒', title: 'Your keepr subscription has ended', body: 'Data sync and alerts have been paused. Resubscribe on Whop to resume monitoring your community.', red: true }
      : null;

  return (
    <div className="space-y-6">
      {/* Billing warning — shown above everything else */}
      {billingBanner && (
        <div className={`rounded-xl border px-4 py-3 flex items-start gap-3 ${billingBanner.red ? 'border-red-500/50 bg-red-500/5' : 'border-amber-500/50 bg-amber-500/5'}`}>
          <span className="mt-0.5 text-base">{billingBanner.emoji}</span>
          <div>
            <p className="text-sm font-semibold text-foreground">{billingBanner.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{billingBanner.body}</p>
          </div>
        </div>
      )}

      {/* Page header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Your community</h1>
        <p className={`text-sm mt-0.5 ${atRiskCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
          {atRiskLabel}
        </p>
      </div>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <HealthOverviewCard
          totalMembers={memberCount}
          changeThisWeek={undefined}
        />
        <AtRiskMRRCard atRiskMRR={atRiskMRR} atRiskCount={atRiskCount} />
        <Card className="rounded-lg shadow-sm p-4">
          <CardHeader className="p-0 pb-1">
            <p className="text-xs sm:text-sm text-muted-foreground">Avg Health Score</p>
          </CardHeader>
          <CardContent className="p-0">
            <p className="text-xl sm:text-2xl font-semibold">{avgScore.toFixed(1)}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">All members</p>
          </CardContent>
        </Card>
        <Card className="rounded-lg shadow-sm p-4">
          <CardHeader className="p-0 pb-1">
            <p className="text-xs sm:text-sm text-muted-foreground">Alerts Today</p>
          </CardHeader>
          <CardContent className="p-0">
            <p className="text-xl sm:text-2xl font-semibold">{alerts.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">unread</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {overLimit && (
            <div className="rounded-xl border border-amber-500/50 bg-amber-500/5 px-4 py-3 flex items-start gap-3">
              <span className="text-amber-500 mt-0.5">⚠️</span>
              <div>
                <p className="text-sm font-medium text-foreground">You've hit your member limit</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Some members aren't visible. Upgrade your plan to see everyone and keep tracking your community.
                </p>
              </div>
            </div>
          )}
          {approachingLimit && nextPlan && (
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-blue-500">📈</span>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    You're at {memberCount} / {PLANS[plan].limit} members
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Almost at your limit. Upgrade to {PLANS[nextPlan].name} to keep tracking as your community grows.
                  </p>
                </div>
              </div>
              <UpgradeButton companyId={companyId} nextPlan={nextPlan} />
            </div>
          )}
          <Card className="rounded-lg shadow-sm p-5">
            <CardHeader className="p-0 pb-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Member Health</p>
                <SyncInfoDialog />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {tableMembers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <svg className="h-5 w-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">No members yet</p>
                    <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                      Your members will appear here automatically. Keepr syncs from Whop in real-time — they show up as soon as there's any activity (a join, renewal, or payment).
                    </p>
                  </div>
                  <SyncInfoDialog />
                </div>
              ) : (
                <MemberHealthTable
                  companyId={companyId}
                  members={tableMembers}
                />
              )}
            </CardContent>
          </Card>
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages} ({memberCount} members)
              </p>
              <div className="flex gap-2">
                {currentPage > 1 && (
                  <a href={`/dashboard/${companyId}?page=${currentPage - 1}`}>
                    <Button variant="outline" size="sm">Previous</Button>
                  </a>
                )}
                {currentPage < totalPages && (
                  <a href={`/dashboard/${companyId}?page=${currentPage + 1}`}>
                    <Button variant="outline" size="sm">Next</Button>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <Card className="rounded-lg shadow-sm p-5">
            <CardHeader className="p-0 pb-2">
              <p className="text-sm font-medium">Health Distribution</p>
            </CardHeader>
            <CardContent className="p-0">
              <HealthDonutChart data={donutData} averageScore={avgScore} />
            </CardContent>
          </Card>
          <AlertFeed
            companyId={companyId}
            alerts={alerts.map((a) => ({
              id: a.id,
              memberId: a.memberId,
              alertType: a.alertType,
              message: a.message,
              createdAt: a.createdAt,
              isRead: a.isRead ?? false,
            }))}
          />
        </div>
      </section>
    </div>
  );
}
