import { headers } from 'next/headers';
import { whopSdk } from '@/lib/whop-sdk';
import { getMemberByWhopUserAndCompany } from '@/lib/db/queries';
import { getHealthScoreByMemberId } from '@/lib/db/queries';
import { MemberStatusCard } from '@/components/experience/member-status-card';
import { PulseSurvey } from '@/components/experience/pulse-survey';

export default async function ExperiencePage({
  params,
}: {
  params: Promise<{ experienceId: string }>;
}) {
  const { experienceId } = await params;
  const headersList = await headers();
  const allHeaders: Record<string, string> = {};
  headersList.forEach((v, k) => { allHeaders[k] = v; });
  console.log('All headers:', JSON.stringify(allHeaders));
  const token = headersList.get('x-whop-user-token') ?? headersList.get('authorization') ?? '';
  if (!token) {
    console.error('No token found. Headers:', JSON.stringify(allHeaders));
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 p-8">
        <p className="text-muted-foreground">No token found. Headers: {JSON.stringify(allHeaders)}</p>
      </div>
    );
  }
  let userId: string;
  try {
    const rawToken = token;
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const result = await whopSdk.verifyUserToken(
      { 'x-whop-user-token': sanitizedToken } as any
    );
    userId = result.userId;
  } catch (err) {
    console.error('verifyUserToken failed:', err);
    const errMsg = err instanceof Error ? err.message : String(err);
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 p-8">
        <p className="text-muted-foreground">Unable to verify your identity.</p>
        <p className="text-xs text-muted-foreground/60">{errMsg}</p>
      </div>
    );
  }
  const access = await (whopSdk as any).users.checkAccess(experienceId, { id: userId });
  if (!access?.has_access) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-8">
        <p className="text-muted-foreground">You don&apos;t have access to this.</p>
      </div>
    );
  }
  const companyId = experienceId;
  const member = await getMemberByWhopUserAndCompany(userId, companyId);
  if (!member) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-8">
        <p className="text-muted-foreground">Member record not found.</p>
      </div>
    );
  }
  const health = await getHealthScoreByMemberId(member.id);
  const displayName = member.name ?? member.username ?? member.email ?? 'there';
  const score = health?.score ?? 50;
  const showSurvey = score < 50;

  return (
    <main className="mx-auto max-w-lg space-y-8 p-6">
      <h1 className="text-xl font-semibold">
        Hey {displayName}, here&apos;s how you&apos;re doing this month
      </h1>
      <MemberStatusCard
        score={score}
        tenureDays={member.tenureDays}
      />
      {showSurvey && (
        <PulseSurvey memberId={member.id} companyId={companyId} />
      )}
    </main>
  );
}
