import { headers } from 'next/headers';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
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
    const errMsg = err instanceof Error ? err.message : String(err);
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 p-8">
        <p className="text-muted-foreground">Unable to verify your identity.</p>
        <p className="text-xs text-muted-foreground/60">{errMsg}</p>
      </div>
    );
  }
  const access = await checkUserAccess(userId, experienceId);
  console.log('Access check result:', access);
  if (!access?.has_access) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-8">
        <p className="text-muted-foreground">You don&apos;t have access to this.</p>
      </div>
    );
  }
  const companyId = headersList.get('x-whop-company-id') ?? experienceId;
  console.log('Using companyId:', companyId, 'userId:', userId);
  const member = await getMemberByWhopUserAndCompany(userId, companyId);
  if (!member) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 p-8">
        <p className="text-muted-foreground">Member record not found.</p>
        <p className="text-sm text-muted-foreground/60">
          Please sync members from the dashboard first. companyId: {companyId}, userId: {userId}
        </p>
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
